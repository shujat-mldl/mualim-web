import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  registerAdminSchoolAction,
  resetStudentPersonalDeviceAction,
  revokeSchoolLabWorkstationAction,
} from '../src/lib/admin/actions.ts';
import {
  resolveDestinationForRole,
  type AuthenticatedSessionContext,
} from '../src/lib/admin/auth.ts';
import {
  DEVICE_COOKIE_MAX_AGE_SEC,
  authorizeSchoolLabWorkstation,
  parseHumanDeviceLabel,
  signLabWorkstationCookieValue,
  signPersonalDeviceCookieValue,
  verifyActiveLabWorkstationFromCookie,
  verifyLabWorkstationCookieValue,
  verifyOrBindSchoolStudentDevice,
  verifyPersonalDeviceCookieValue,
} from '../src/lib/admin/device-guard.ts';
import {
  getDevPreviewAdminStore,
  resetDevPreviewAdminStore,
} from '../src/lib/admin/queries.ts';
import {
  DIRECT_POOL_SCHOOL_CODE,
  DIRECT_POOL_SCHOOL_ID,
  LAB_STATION_COOKIE_NAME,
  MUALIM_HQ_SCHOOL_CODE,
  MUALIM_HQ_SCHOOL_ID,
  PERSONAL_DEVICE_COOKIE_NAME,
  UNBOUND_RESET_DEVICE_SHA256,
} from '../src/types/commercial.ts';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

function makeSession(
  overrides: Partial<AuthenticatedSessionContext>
): AuthenticatedSessionContext {
  const role = overrides.role ?? 'student';
  return {
    userId: overrides.userId ?? 'stu-default-1',
    email: overrides.email ?? 'student@school.edu.pk',
    fullName: overrides.fullName ?? 'Ayesha Siddiqui',
    role,
    schoolId: overrides.schoolId ?? '00000000-0000-4000-8000-000000000094',
    schoolCode: overrides.schoolCode ?? 'LHR-094',
    schoolName: overrides.schoolName ?? 'Mualim Preview Campus',
    tenantKind: overrides.tenantKind ?? 'school',
    isSchoolActive: overrides.isSchoolActive ?? true,
    isDevPreview: overrides.isDevPreview ?? true,
    destination: overrides.destination ?? resolveDestinationForRole(role),
  };
}

describe('Wave ADM-4 — School Student 1-Personal-Device & Authorized Lab PC Cryptographic Guard', () => {
  it('Test 1 — HMAC Cookie Signers, Tamper Rejection & Human Device Label Parser', () => {
    const secretA = 'unit-test-hmac-secret-alpha-2026';
    const secretB = 'unit-test-hmac-secret-beta-2026';
    const rawToken = 'a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90';

    // Personal device cookie sign & verify
    const signedPersonal = signPersonalDeviceCookieValue(rawToken, secretA);
    const verifiedPersonal = verifyPersonalDeviceCookieValue(
      signedPersonal,
      secretA
    );
    assert.ok(verifiedPersonal, 'Valid personal cookie must verify');
    assert.equal(verifiedPersonal.rawToken, rawToken);
    assert.match(verifiedPersonal.tokenSha256, /^[0-9a-f]{64}$/);

    // Tamper cases on personal cookie
    assert.equal(
      verifyPersonalDeviceCookieValue(signedPersonal, secretB),
      null,
      'Wrong secret must reject'
    );
    const [pTok = '', pSig = ''] = signedPersonal.split('.');
    assert.ok(pTok.length > 0 && pSig.length > 0);
    const flippedSig = (pSig[0] === '0' ? '1' : '0') + pSig.slice(1);
    assert.equal(
      verifyPersonalDeviceCookieValue(`${pTok}.${flippedSig}`, secretA),
      null,
      'Tampered signature must reject'
    );
    const flippedTok = (pTok[0] === 'a' ? 'b' : 'a') + pTok.slice(1);
    assert.equal(
      verifyPersonalDeviceCookieValue(`${flippedTok}.${pSig}`, secretA),
      null,
      'Tampered raw token must reject'
    );
    assert.equal(verifyPersonalDeviceCookieValue(null, secretA), null);
    assert.equal(verifyPersonalDeviceCookieValue('only-one-part', secretA), null);
    assert.equal(
      verifyPersonalDeviceCookieValue(`${signedPersonal}.extra`, secretA),
      null
    );

    // Lab workstation cookie sign & verify
    const workstationId = '11111111-1111-4111-8111-111111111111';
    const schoolId = '22222222-2222-4222-8222-222222222222';
    const signedLab = signLabWorkstationCookieValue(
      { workstationId, schoolId, rawToken },
      secretA
    );
    const verifiedLab = verifyLabWorkstationCookieValue(signedLab, secretA);
    assert.ok(verifiedLab, 'Valid lab cookie must verify');
    assert.equal(verifiedLab.workstationId, workstationId);
    assert.equal(verifiedLab.schoolId, schoolId);
    assert.equal(verifiedLab.rawToken, rawToken);
    assert.equal(verifiedLab.tokenSha256, verifiedPersonal.tokenSha256);

    // Tamper cases on lab cookie
    assert.equal(
      verifyLabWorkstationCookieValue(signedLab, secretB),
      null,
      'Wrong secret must reject lab cookie'
    );
    const [, , , labSig] = signedLab.split('.');
    assert.equal(
      verifyLabWorkstationCookieValue(
        `${workstationId}.33333333-3333-4333-8333-333333333333.${rawToken}.${labSig}`,
        secretA
      ),
      null,
      'Altered schoolId in lab cookie must fail HMAC'
    );
    assert.equal(
      verifyLabWorkstationCookieValue(
        `99999999-9999-4999-8999-999999999999.${schoolId}.${rawToken}.${labSig}`,
        secretA
      ),
      null,
      'Altered workstationId in lab cookie must fail HMAC'
    );
    assert.equal(
      verifyLabWorkstationCookieValue(`${workstationId}.${schoolId}.${rawToken}`, secretA),
      null,
      'Truncated lab cookie must reject'
    );

    // Human User-Agent parser
    assert.equal(
      parseHumanDeviceLabel(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
      ),
      'Chrome on Windows'
    );
    assert.equal(
      parseHumanDeviceLabel(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'
      ),
      'Safari on iPhone'
    );
    assert.equal(
      parseHumanDeviceLabel(
        'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
      ),
      'Chrome on Android'
    );
    assert.equal(
      parseHumanDeviceLabel(
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0'
      ),
      'Edge on macOS'
    );
    assert.equal(
      parseHumanDeviceLabel(
        'Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:131.0) Gecko/20100101 Firefox/131.0'
      ),
      'Firefox on Linux'
    );
    assert.equal(parseHumanDeviceLabel(null), 'Personal Browser');
    assert.equal(parseHumanDeviceLabel(''), 'Personal Browser');
  });

  it('Test 2 — School Lab Workstation PIN Authorization, Unlimited Multi-Student Lab Usage & Instant Admin Revocation', async () => {
    resetDevPreviewAdminStore();

    const created = await registerAdminSchoolAction(
      { name: 'Lahore Grammar Senior', code: 'LGS-401', city: 'Lahore' },
      { devPreviewRole: 'super_admin' }
    );
    assert.equal(created.ok, true);
    if (!created.ok) return;

    const schoolId = created.school.id;
    const validPin = created.oneTimeLabSetupPin;

    // Reserved system codes must be rejected
    const reservedInd = await authorizeSchoolLabWorkstation({
      schoolCode: DIRECT_POOL_SCHOOL_CODE,
      stationLabel: 'Bad-PC-01',
      labSetupPin: validPin,
      useDevPreviewStore: true,
    });
    assert.equal(reservedInd.ok, false);
    if (!reservedInd.ok) assert.equal(reservedInd.errorCode, 'SCHOOL_NOT_FOUND');

    const reservedHq = await authorizeSchoolLabWorkstation({
      schoolCode: MUALIM_HQ_SCHOOL_CODE,
      stationLabel: 'Bad-PC-02',
      labSetupPin: validPin,
      useDevPreviewStore: true,
    });
    assert.equal(reservedHq.ok, false);
    if (!reservedHq.ok) assert.equal(reservedHq.errorCode, 'SCHOOL_NOT_FOUND');

    // Wrong PIN must be rejected
    const wrongPin = await authorizeSchoolLabWorkstation({
      schoolCode: 'LGS-401',
      stationLabel: 'Lab-PC-01',
      labSetupPin: 'LAB-WRONG-0000',
      useDevPreviewStore: true,
    });
    assert.equal(wrongPin.ok, false);
    if (!wrongPin.ok) assert.equal(wrongPin.errorCode, 'INVALID_LAB_SETUP_PIN');

    // Teacher of a DIFFERENT school cannot authorize LGS-401 without PIN
    const crossSchoolTeacher = makeSession({
      userId: 'teacher-other-school',
      role: 'teacher',
      schoolId: '00000000-0000-4000-8000-000000000094',
      schoolCode: 'LHR-094',
    });
    const deniedCrossTeacher = await authorizeSchoolLabWorkstation({
      schoolCode: 'LGS-401',
      stationLabel: 'Lab-PC-Spoof',
      callerSession: crossSchoolTeacher,
      useDevPreviewStore: true,
    });
    assert.equal(deniedCrossTeacher.ok, false);
    if (!deniedCrossTeacher.ok) {
      assert.equal(deniedCrossTeacher.errorCode, 'INVALID_LAB_SETUP_PIN');
    }

    // Valid one-time Lab Setup PIN authorizes Lab-PC-01
    const authPc1 = await authorizeSchoolLabWorkstation({
      schoolCode: 'LGS-401',
      stationLabel: 'Lab-PC-01',
      labSetupPin: validPin,
      useDevPreviewStore: true,
    });
    assert.equal(authPc1.ok, true);
    if (!authPc1.ok) return;
    assert.equal(authPc1.schoolCode, 'LGS-401');
    assert.equal(authPc1.stationLabel, 'Lab-PC-01');

    // Verify cookie resolves actively for LGS-401
    const activeCheck = await verifyActiveLabWorkstationFromCookie({
      labCookieValue: authPc1.cookieValue,
      expectedSchoolId: schoolId,
      useDevPreviewStore: true,
    });
    assert.ok(activeCheck);
    assert.equal(activeCheck.workstationId, authPc1.workstationId);
    assert.equal(activeCheck.stationLabel, 'Lab-PC-01');

    // 3 different students of LGS-401 sign in sequentially on Lab-PC-01 -> ZERO personal device slots consumed
    const store = getDevPreviewAdminStore();
    const initialDeviceCount = store.personalDevices.length;

    for (const n of [1, 2, 3]) {
      const stuSession = makeSession({
        userId: `lgs401-stu-${n}`,
        fullName: `Student ${n}`,
        email: `stu${n}@lgs401.edu.pk`,
        schoolId,
        schoolCode: 'LGS-401',
        schoolName: 'Lahore Grammar Senior',
        tenantKind: 'school',
      });
      const decision = await verifyOrBindSchoolStudentDevice({
        session: stuSession,
        labCookieValue: authPc1.cookieValue,
        personalCookieValue: null,
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0',
        useDevPreviewStore: true,
      });
      assert.equal(decision.allowed, true);
      if (decision.allowed) {
        assert.equal(decision.mode, 'authorized_school_lab_pc');
        assert.equal(decision.stationLabel, 'Lab-PC-01');
        assert.equal(decision.setPersonalDeviceCookieValue, undefined);
      }
    }

    assert.equal(
      store.personalDevices.length,
      initialDeviceCount,
      'Lab PC sign-ins must never consume student personal device slots'
    );

    // Same-school Teacher can also authorize Lab-PC-02 without PIN
    const sameSchoolTeacher = makeSession({
      userId: 'teacher-lgs-401',
      role: 'teacher',
      schoolId,
      schoolCode: 'LGS-401',
    });
    const authPc2 = await authorizeSchoolLabWorkstation({
      schoolCode: 'LGS-401',
      stationLabel: 'Lab-PC-02',
      callerSession: sameSchoolTeacher,
      useDevPreviewStore: true,
    });
    assert.equal(authPc2.ok, true);

    // Admin revokes Lab-PC-01 -> immediately invalidates cookie
    const revoked = await revokeSchoolLabWorkstationAction(
      { workstationId: authPc1.workstationId },
      { devPreviewRole: 'super_admin' }
    );
    assert.equal(revoked.ok, true);

    const afterRevoke = await verifyActiveLabWorkstationFromCookie({
      labCookieValue: authPc1.cookieValue,
      expectedSchoolId: schoolId,
      useDevPreviewStore: true,
    });
    assert.equal(afterRevoke, null, 'Revoked workstation cookie must fail immediately');

    // Subsequent student login using revoked Lab-PC-01 cookie falls back to personal device binding
    const postRevokeDecision = await verifyOrBindSchoolStudentDevice({
      session: makeSession({
        userId: 'lgs401-stu-post-revoke',
        schoolId,
        schoolCode: 'LGS-401',
        tenantKind: 'school',
      }),
      labCookieValue: authPc1.cookieValue,
      personalCookieValue: null,
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0',
      useDevPreviewStore: true,
    });
    assert.equal(postRevokeDecision.allowed, true);
    if (postRevokeDecision.allowed) {
      assert.equal(postRevokeDecision.mode, 'personal_device_newly_bound');
    }
  });

  it('Test 3 — School Student "One and Only One Personal Device" Binding & 2nd Personal Device Block', async () => {
    resetDevPreviewAdminStore();

    const schoolRes = await registerAdminSchoolAction(
      { name: 'Karachi Grammar School', code: 'KGS-202', city: 'Karachi' },
      { devPreviewRole: 'super_admin' }
    );
    assert.equal(schoolRes.ok, true);
    if (!schoolRes.ok) return;

    const labRes = await authorizeSchoolLabWorkstation({
      schoolCode: 'KGS-202',
      stationLabel: 'KGS-Lab-01',
      labSetupPin: schoolRes.oneTimeLabSetupPin,
      useDevPreviewStore: true,
    });
    assert.equal(labRes.ok, true);
    if (!labRes.ok) return;

    const studentA = makeSession({
      userId: 'kgs-stu-alpha',
      fullName: 'Bilal Ahmed',
      email: 'bilal@kgs202.edu.pk',
      schoolId: schoolRes.school.id,
      schoolCode: 'KGS-202',
      schoolName: 'Karachi Grammar School',
      tenantKind: 'school',
    });

    // 1st personal login (Chrome on Windows laptop) -> binds atomically
    const firstLogin = await verifyOrBindSchoolStudentDevice({
      session: studentA,
      labCookieValue: null,
      personalCookieValue: null,
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
      useDevPreviewStore: true,
    });
    assert.equal(firstLogin.allowed, true);
    if (!firstLogin.allowed) return;
    assert.equal(firstLogin.mode, 'personal_device_newly_bound');
    assert.equal(firstLogin.deviceLabel, 'Chrome on Windows');
    assert.ok(firstLogin.setPersonalDeviceCookieValue);
    const laptopCookie = firstLogin.setPersonalDeviceCookieValue;

    // Repeat login on the SAME personal laptop -> verified cleanly without re-issuing cookie
    const repeatLogin = await verifyOrBindSchoolStudentDevice({
      session: studentA,
      labCookieValue: null,
      personalCookieValue: laptopCookie,
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
      useDevPreviewStore: true,
    });
    assert.equal(repeatLogin.allowed, true);
    if (repeatLogin.allowed) {
      assert.equal(repeatLogin.mode, 'personal_device_verified');
      assert.equal(repeatLogin.deviceLabel, 'Chrome on Windows');
      assert.equal(repeatLogin.setPersonalDeviceCookieValue, undefined);
    }

    // 2nd personal device (iPhone Safari, no cookie) -> STRICTLY BLOCKED
    const secondDeviceNoCookie = await verifyOrBindSchoolStudentDevice({
      session: studentA,
      labCookieValue: null,
      personalCookieValue: null,
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Version/17.5 Mobile/15E148 Safari/604.1',
      useDevPreviewStore: true,
    });
    assert.equal(secondDeviceNoCookie.allowed, false);
    if (!secondDeviceNoCookie.allowed) {
      assert.equal(secondDeviceNoCookie.code, 'PERSONAL_DEVICE_LIMIT_REACHED');
      assert.equal(secondDeviceNoCookie.boundDeviceLabel, 'Chrome on Windows');
      assert.match(secondDeviceNoCookie.error, /Chrome on Windows/);
      assert.match(secondDeviceNoCookie.error, /School Computer Lab PC/);
      assert.match(secondDeviceNoCookie.error, /Mualim administrator/i);
    }

    // 2nd personal device with a DIFFERENT signed personal cookie -> STRICTLY BLOCKED
    const otherDeviceCookie = signPersonalDeviceCookieValue('ff'.repeat(32));
    const secondDeviceWrongCookie = await verifyOrBindSchoolStudentDevice({
      session: studentA,
      labCookieValue: null,
      personalCookieValue: otherDeviceCookie,
      userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/131.0.0.0 Mobile',
      useDevPreviewStore: true,
    });
    assert.equal(secondDeviceWrongCookie.allowed, false);
    if (!secondDeviceWrongCookie.allowed) {
      assert.equal(
        secondDeviceWrongCookie.code,
        'PERSONAL_DEVICE_LIMIT_REACHED'
      );
    }

    // Student A can STILL sign in freely on their school's authorized Lab PC
    const labLogin = await verifyOrBindSchoolStudentDevice({
      session: studentA,
      labCookieValue: labRes.cookieValue,
      personalCookieValue: null,
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0',
      useDevPreviewStore: true,
    });
    assert.equal(labLogin.allowed, true);
    if (labLogin.allowed) {
      assert.equal(labLogin.mode, 'authorized_school_lab_pc');
      assert.equal(labLogin.stationLabel, 'KGS-Lab-01');
    }
  });

  it('Test 4 — Cross-School Lab Cookie Spoof Defense', async () => {
    resetDevPreviewAdminStore();

    const schoolA = await registerAdminSchoolAction(
      { name: 'School Alpha', code: 'SCH-A01', city: 'Lahore' },
      { devPreviewRole: 'super_admin' }
    );
    const schoolB = await registerAdminSchoolAction(
      { name: 'School Beta', code: 'SCH-B02', city: 'Islamabad' },
      { devPreviewRole: 'super_admin' }
    );
    assert.equal(schoolA.ok, true);
    assert.equal(schoolB.ok, true);
    if (!schoolA.ok || !schoolB.ok) return;

    const labA = await authorizeSchoolLabWorkstation({
      schoolCode: 'SCH-A01',
      stationLabel: 'Alpha-Lab-01',
      labSetupPin: schoolA.oneTimeLabSetupPin,
      useDevPreviewStore: true,
    });
    assert.equal(labA.ok, true);
    if (!labA.ok) return;

    // School A's lab cookie MUST NOT verify when expectedSchoolId is School B
    const crossVerify = await verifyActiveLabWorkstationFromCookie({
      labCookieValue: labA.cookieValue,
      expectedSchoolId: schoolB.school.id,
      useDevPreviewStore: true,
    });
    assert.equal(
      crossVerify,
      null,
      'School A lab cookie must never validate for School B'
    );

    // Student of School B presenting School A's lab cookie is NOT treated as a lab PC
    const studentB = makeSession({
      userId: 'sch-b-stu-1',
      fullName: 'Hina Tariq',
      email: 'hina@schb.edu.pk',
      schoolId: schoolB.school.id,
      schoolCode: 'SCH-B02',
      schoolName: 'School Beta',
      tenantKind: 'school',
    });

    const firstAttempt = await verifyOrBindSchoolStudentDevice({
      session: studentB,
      labCookieValue: labA.cookieValue,
      personalCookieValue: null,
      userAgent: 'Mozilla/5.0 (Windows NT 10.0) Chrome/131.0.0.0',
      useDevPreviewStore: true,
    });
    assert.equal(firstAttempt.allowed, true);
    if (firstAttempt.allowed) {
      assert.equal(firstAttempt.mode, 'personal_device_newly_bound');
    }

    // 2nd browser for Student B STILL cannot bypass via School A's lab cookie
    const secondAttempt = await verifyOrBindSchoolStudentDevice({
      session: studentB,
      labCookieValue: labA.cookieValue,
      personalCookieValue: null,
      userAgent: 'Mozilla/5.0 (iPhone) Safari/604.1',
      useDevPreviewStore: true,
    });
    assert.equal(secondAttempt.allowed, false);
    if (!secondAttempt.allowed) {
      assert.equal(secondAttempt.code, 'PERSONAL_DEVICE_LIMIT_REACHED');
    }
  });

  it('Test 5 — Staff/Independent Exemptions & Strictly Admin-Only Personal Device Reset Re-Bind Flow', async () => {
    resetDevPreviewAdminStore();

    // 1. Independent Learner is 100% exempt
    const independentDecision = await verifyOrBindSchoolStudentDevice({
      session: makeSession({
        userId: 'ind-user-99',
        role: 'student',
        schoolId: DIRECT_POOL_SCHOOL_ID,
        schoolCode: DIRECT_POOL_SCHOOL_CODE,
        tenantKind: 'independent_pool',
      }),
      labCookieValue: null,
      personalCookieValue: null,
      useDevPreviewStore: true,
    });
    assert.equal(independentDecision.allowed, true);
    if (independentDecision.allowed) {
      assert.equal(independentDecision.mode, 'exempt_independent');
    }

    // 2. Mualim Staff, Teacher, Coordinator & Super Admin are 100% exempt
    for (const role of [
      'mualim_staff',
      'teacher',
      'coordinator',
      'super_admin',
    ] as const) {
      const staffDecision = await verifyOrBindSchoolStudentDevice({
        session: makeSession({
          userId: `role-${role}`,
          role,
          schoolId:
            role === 'mualim_staff' || role === 'super_admin'
              ? MUALIM_HQ_SCHOOL_ID
              : '00000000-0000-4000-8000-000000000094',
          schoolCode:
            role === 'mualim_staff' || role === 'super_admin'
              ? MUALIM_HQ_SCHOOL_CODE
              : 'LHR-094',
          tenantKind:
            role === 'mualim_staff' || role === 'super_admin'
              ? 'mualim_hq'
              : 'school',
        }),
        labCookieValue: null,
        personalCookieValue: null,
        useDevPreviewStore: true,
      });
      assert.equal(staffDecision.allowed, true);
      if (staffDecision.allowed) {
        assert.equal(staffDecision.mode, 'exempt_staff');
      }
    }

    // 3. School student binds old laptop, Teacher fails to reset, Super Admin resets, new phone re-binds & old laptop is locked out
    const schoolStudent = makeSession({
      userId: 'stu-reset-flow-1',
      fullName: 'Usman Farooq',
      email: 'usman@lhr094.edu.pk',
      schoolId: '00000000-0000-4000-8000-000000000094',
      schoolCode: 'LHR-094',
      tenantKind: 'school',
    });

    const bindLaptop = await verifyOrBindSchoolStudentDevice({
      session: schoolStudent,
      labCookieValue: null,
      personalCookieValue: null,
      userAgent: 'Mozilla/5.0 (Windows NT 10.0) Chrome/131.0.0.0',
      useDevPreviewStore: true,
    });
    assert.equal(bindLaptop.allowed, true);
    if (!bindLaptop.allowed || !bindLaptop.setPersonalDeviceCookieValue) return;
    const oldLaptopCookie = bindLaptop.setPersonalDeviceCookieValue;

    // Teacher MUST NOT be allowed to reset student personal device
    const teacherResetAttempt = await resetStudentPersonalDeviceAction(
      { studentUserId: schoolStudent.userId },
      { devPreviewRole: 'teacher' }
    );
    assert.equal(teacherResetAttempt.ok, false);
    if (!teacherResetAttempt.ok) {
      assert.equal(teacherResetAttempt.errorCode, 'FORBIDDEN_SUPER_ADMIN_ONLY');
    }

    // Super Admin executes reset -> sets UNBOUND_RESET_DEVICE_SHA256 & increments resetCount to 1
    const adminReset = await resetStudentPersonalDeviceAction(
      { studentUserId: schoolStudent.userId },
      { devPreviewRole: 'super_admin' }
    );
    assert.equal(adminReset.ok, true);
    if (!adminReset.ok) return;
    assert.equal(adminReset.device.resetCount, 1);
    assert.equal(adminReset.device.isCurrentlyBound, false);

    const store = getDevPreviewAdminStore();
    const rowAfterReset = store.personalDevices.find(
      (d) => d.userId === schoolStudent.userId
    );
    assert.ok(rowAfterReset);
    assert.equal(rowAfterReset.deviceTokenSha256, UNBOUND_RESET_DEVICE_SHA256);

    // Student signs in from NEW personal iPhone -> cleanly re-binds & preserves resetCount = 1
    const rebindPhone = await verifyOrBindSchoolStudentDevice({
      session: schoolStudent,
      labCookieValue: null,
      personalCookieValue: null,
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Version/17.5 Mobile/15E148 Safari/604.1',
      useDevPreviewStore: true,
    });
    assert.equal(rebindPhone.allowed, true);
    if (!rebindPhone.allowed || !rebindPhone.setPersonalDeviceCookieValue) return;
    assert.equal(rebindPhone.mode, 'personal_device_rebound_after_admin_reset');
    assert.equal(rebindPhone.deviceLabel, 'Safari on iPhone');
    const newPhoneCookie = rebindPhone.setPersonalDeviceCookieValue;
    assert.equal(rowAfterReset.resetCount, 1);

    // New iPhone verifies smoothly
    const verifyNewPhone = await verifyOrBindSchoolStudentDevice({
      session: schoolStudent,
      labCookieValue: null,
      personalCookieValue: newPhoneCookie,
      userAgent: 'Mozilla/5.0 (iPhone) Safari/604.1',
      useDevPreviewStore: true,
    });
    assert.equal(verifyNewPhone.allowed, true);
    if (verifyNewPhone.allowed) {
      assert.equal(verifyNewPhone.mode, 'personal_device_verified');
    }

    // Old Windows laptop cookie is now PERMANENTLY locked out
    const oldLaptopRetry = await verifyOrBindSchoolStudentDevice({
      session: schoolStudent,
      labCookieValue: null,
      personalCookieValue: oldLaptopCookie,
      userAgent: 'Mozilla/5.0 (Windows NT 10.0) Chrome/131.0.0.0',
      useDevPreviewStore: true,
    });
    assert.equal(oldLaptopRetry.allowed, false);
    if (!oldLaptopRetry.allowed) {
      assert.equal(oldLaptopRetry.code, 'PERSONAL_DEVICE_LIMIT_REACHED');
      assert.equal(oldLaptopRetry.boundDeviceLabel, 'Safari on iPhone');
    }
  });

  it('Test 6 — HttpOnly Cookie Flags, /login Invariant Preservation, CSS Budget & Hygiene Audit', () => {
    // 1. Cookie name & lifetime constants
    assert.equal(LAB_STATION_COOKIE_NAME, 'mualim_lab_station');
    assert.equal(PERSONAL_DEVICE_COOKIE_NAME, 'mualim_personal_device');
    assert.equal(DEVICE_COOKIE_MAX_AGE_SEC, 31_536_000);

    // 2. HttpOnly & security flags on both API routes
    const labRouteSrc = readRepoFile('src/app/api/auth/lab-workstation/route.ts');
    const sessionDestSrc = readRepoFile(
      'src/app/api/auth/session-destination/route.ts'
    );
    const routeSources: ReadonlyArray<readonly [string, string]> = [
      ['lab-workstation/route.ts', labRouteSrc],
      ['session-destination/route.ts', sessionDestSrc],
    ];
    for (const [label, src] of routeSources) {
      assert.match(src, /httpOnly:\s*true/, `${label} must set httpOnly: true`);
      assert.match(src, /sameSite:\s*'lax'/, `${label} must set sameSite: 'lax'`);
      assert.match(
        src,
        /secure:\s*process\.env\.NODE_ENV === 'production'/,
        `${label} must set production-conditional secure flag`
      );
      assert.match(src, /path:\s*'\/'/, `${label} must set path: '/'`);
      assert.match(
        src,
        /maxAge:\s*DEVICE_COOKIE_MAX_AGE_SEC/,
        `${label} must set 365-day maxAge`
      );
    }

    // 3. Protected student layout enforces device access & mounts claim bridge
    const studentLayoutSrc = readRepoFile('src/app/(student)/layout.tsx');
    assert.match(studentLayoutSrc, /inspectActiveStudentDeviceAccess/);
    assert.match(studentLayoutSrc, /<PersonalDeviceBlockedGate\b/);
    assert.match(studentLayoutSrc, /<PersonalDeviceClaimBridge\s*\/>/);

    // 4. /login invariants: zero mount fetch to lab-workstation, zero forbidden strings
    const loginSrc = readRepoFile('src/app/(auth)/login/page.tsx');
    assert.doesNotMatch(
      loginSrc,
      /\/api\/auth\/lab-workstation/,
      '/login must NOT fetch /api/auth/lab-workstation directly on mount (modal handles it when opened)'
    );
    assert.match(loginSrc, /<LabWorkstationSetupModal\b/);
    assert.doesNotMatch(loginSrc, /useSearchParams/);
    assert.doesNotMatch(loginSrc, /Lab Teacher/);
    assert.doesNotMatch(
      loginSrc,
      /\/olevel\b|\/board-prep\b|O-Level|\/career\b|Career\s*&\s*Interviews|\/pte\b|\/duolingo\b|Coming\s+Soon/i
    );
    assert.doesNotMatch(
      loginSrc,
      /redeemAccessVoucherAction|SPK-XXXX-XXXX-XXXX|IND-DIRECT/
    );

    // 5. Strictly Admin-only reset: zero resetStudentPersonalDeviceAction in teacher views
    const teacherAnalyticsSrc = readRepoFile(
      'src/components/features/teacher/TeacherAnalyticsClient.tsx'
    );
    assert.doesNotMatch(teacherAnalyticsSrc, /resetStudentPersonalDeviceAction/);
    assert.doesNotMatch(teacherAnalyticsSrc, /Reset Personal Device/i);

    // 6. globals.css untouched, < 14,450 lines, balanced braces
    const globalsDiff = execSync('git diff -- src/app/globals.css', {
      encoding: 'utf8',
    }).trim();
    assert.equal(globalsDiff, '', 'src/app/globals.css must remain completely untouched');
    const globalsCss = readRepoFile('src/app/globals.css');
    const globalsLines = globalsCss.split('\n').length;
    assert.ok(
      globalsLines < 14450,
      `globals.css must stay < 14,450 lines (got ${globalsLines})`
    );
    const gOpen = (globalsCss.match(/\{/g) ?? []).length;
    const gClose = (globalsCss.match(/\}/g) ?? []).length;
    assert.equal(gOpen, gClose, 'globals.css braces must be balanced');

    // 7. commercial.css balanced braces & >= 12px / >= 0.75rem font floor
    const commercialCss = readRepoFile('src/app/(public)/commercial.css');
    const cOpen = (commercialCss.match(/\{/g) ?? []).length;
    const cClose = (commercialCss.match(/\}/g) ?? []).length;
    assert.equal(cOpen, cClose, 'commercial.css braces must be balanced');
    for (const m of commercialCss.matchAll(/font-size:\s*([0-9.]+)(px|rem)/g)) {
      const value = Number(m[1]);
      const unit = m[2];
      if (unit === 'px') {
        assert.ok(value >= 12, `commercial.css font-size ${value}px < 12px`);
      } else {
        assert.ok(value >= 0.75, `commercial.css font-size ${value}rem < 0.75rem`);
      }
    }

    // 8. Zero Cobalt/purple hex tokens, zero <h3>, and zero style={{ across Wave ADM-4 scoped files
    const forbiddenHexRe =
      /#(?:1D4ED8|2563EB|3B82F6|60A5FA|7C3AED|8B5CF6|9333EA|6366F1|4F46E5)\b/i;
    const scopedUiAndCodeFiles = [
      'src/types/commercial.ts',
      'src/lib/admin/device-guard.ts',
      'src/app/api/auth/lab-workstation/route.ts',
      'src/app/api/auth/session-destination/route.ts',
      'src/components/features/commercial/PersonalDeviceEnforcementClient.tsx',
      'src/app/(auth)/login/page.tsx',
      'src/app/(student)/layout.tsx',
      'src/app/(public)/commercial.css',
    ];
    for (const relPath of scopedUiAndCodeFiles) {
      const src = readRepoFile(relPath);
      assert.doesNotMatch(
        src,
        forbiddenHexRe,
        `${relPath} must contain zero Cobalt/purple hex tokens`
      );
      if (relPath.endsWith('.tsx')) {
        assert.doesNotMatch(src, /<h3\b/i, `${relPath} must contain zero <h3> tags`);
        assert.doesNotMatch(
          src,
          /style=\{\{/,
          `${relPath} must contain zero inline style={{...}} objects`
        );
      }
    }
  });
});
