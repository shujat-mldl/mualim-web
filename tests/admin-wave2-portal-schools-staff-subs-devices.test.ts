import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  activateIndependentMonthlySubscriptionAction,
  cancelIndependentSubscriptionAction,
  extendIndependentTrialAction,
  provisionMualimStaffAction,
  provisionSchoolTeacherAction,
  registerAdminSchoolAction,
  removeMualimStaffAction,
  resetStudentPersonalDeviceAction,
  revokeSchoolLabWorkstationAction,
  rotateSchoolLabSetupPinAction,
  toggleAdminSchoolActiveAction,
} from '../src/lib/admin/actions.ts';
import { requireSuperAdminActionSession } from '../src/lib/admin/auth.ts';
import {
  computeIndependentLearnerEffectiveState,
  generateSchoolLabSetupPin,
  getDevPreviewAdminStore,
  loadAdminPortalDashboardData,
  resetDevPreviewAdminStore,
} from '../src/lib/admin/queries.ts';
import {
  DIRECT_POOL_SCHOOL_CODE,
  INDEPENDENT_MONTHLY_PRICE_PKR,
  MUALIM_HQ_SCHOOL_CODE,
  UNBOUND_RESET_DEVICE_SHA256,
  type SystemUserRole,
} from '../src/types/commercial.ts';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

describe('Wave ADM-2 — 4-Tab Super-Admin Operational Portal (Schools, Teachers, Mualim Staff, Subscriptions & Devices)', () => {
  it('Test 1 — Super-Admin Action Gate Blocks Students, Teachers, Coordinators & Mualim Staff Across Every Admin Action', async () => {
    resetDevPreviewAdminStore();

    const nonAdminRoles: readonly SystemUserRole[] = [
      'student',
      'teacher',
      'coordinator',
      'mualim_staff',
    ];

    for (const role of nonAdminRoles) {
      const gateRes = await requireSuperAdminActionSession({
        devPreviewRole: role,
      });
      assert.equal(gateRes.ok, false, `Role ${role} must be rejected`);
      if (!gateRes.ok) {
        assert.equal(gateRes.errorCode, 'FORBIDDEN_SUPER_ADMIN_ONLY');
      }
    }

    const adminRes = await requireSuperAdminActionSession({
      devPreviewRole: 'super_admin',
    });
    assert.equal(adminRes.ok, true);

    // Every single one of the 11 exported admin server actions must reject non-super_admin roles
    const blockedCalls = await Promise.all([
      registerAdminSchoolAction(
        { name: 'Test School', code: 'TST-01' },
        { devPreviewRole: 'teacher' }
      ),
      toggleAdminSchoolActiveAction(
        { schoolId: '00000000-0000-4000-8000-000000000094', isActive: false },
        { devPreviewRole: 'coordinator' }
      ),
      rotateSchoolLabSetupPinAction(
        { schoolId: '00000000-0000-4000-8000-000000000094' },
        { devPreviewRole: 'student' }
      ),
      provisionSchoolTeacherAction(
        {
          schoolId: '00000000-0000-4000-8000-000000000094',
          fullName: 'Blocked Teacher',
          email: 'blocked@school.edu.pk',
          password: 'password123',
        },
        { devPreviewRole: 'mualim_staff' }
      ),
      provisionMualimStaffAction(
        {
          fullName: 'Blocked Staff',
          email: 'blocked.staff@mualim.app',
          password: 'password123',
        },
        { devPreviewRole: 'teacher' }
      ),
      removeMualimStaffAction(
        { targetUserId: 'dev-mualim-staff-1' },
        { devPreviewRole: 'mualim_staff' }
      ),
      activateIndependentMonthlySubscriptionAction(
        { userId: 'dev-ind-post-trial' },
        { devPreviewRole: 'coordinator' }
      ),
      extendIndependentTrialAction(
        { userId: 'dev-ind-post-trial' },
        { devPreviewRole: 'teacher' }
      ),
      cancelIndependentSubscriptionAction(
        { userId: 'dev-ind-subscribed' },
        { devPreviewRole: 'student' }
      ),
      resetStudentPersonalDeviceAction(
        { studentUserId: 'dev-stu-1' },
        { devPreviewRole: 'teacher' }
      ),
      revokeSchoolLabWorkstationAction(
        { workstationId: 'dev-lab-pc-1' },
        { devPreviewRole: 'coordinator' }
      ),
    ]);

    for (const res of blockedCalls) {
      assert.equal(res.ok, false);
      if (!res.ok) {
        assert.equal(res.errorCode, 'FORBIDDEN_SUPER_ADMIN_ONLY');
      }
    }
  });

  it('Test 2 — School Registration (Custom Admin Code + One-Time Lab Setup PIN), Reserved/Duplicate Guards, Pause/Activate & Teacher Provisioning', async () => {
    resetDevPreviewAdminStore();

    // 1. Lab Setup PIN format & SHA-256 digest verification
    const pinSample = generateSchoolLabSetupPin();
    assert.match(
      pinSample.plaintextPin,
      /^LAB-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/
    );
    assert.match(pinSample.pinSha256, /^[0-9a-f]{64}$/);
    assert.equal(pinSample.pinHint, `${pinSample.plaintextPin.slice(0, 8)}-••••`);

    // 2. Register new school with custom Admin code
    const created = await registerAdminSchoolAction({
      name: 'Lahore Grammar School, Johar Town',
      code: '  lgs-jt ',
      city: 'Lahore',
      sharedLabTimeoutSec: 900,
    });
    assert.equal(created.ok, true);
    if (!created.ok) return;

    assert.equal(created.school.code, 'LGS-JT');
    assert.equal(created.school.isActive, true);
    assert.match(
      created.oneTimeLabSetupPin,
      /^LAB-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/
    );

    // Ensure plaintext PIN is never stored in store (only 64-hex SHA-256 + masked hint)
    const storeSchool = getDevPreviewAdminStore().schools.find(
      (s) => s.id === created.school.id
    );
    assert.ok(storeSchool);
    assert.match(storeSchool.labSetupPinSha256 ?? '', /^[0-9a-f]{64}$/);
    assert.notEqual(storeSchool.labSetupPinSha256, created.oneTimeLabSetupPin);
    assert.equal(
      storeSchool.labSetupPinHint,
      `${created.oneTimeLabSetupPin.slice(0, 8)}-••••`
    );

    // 3. Reject reserved system codes & duplicate codes
    const reservedInd = await registerAdminSchoolAction({
      name: 'Spoofed Direct',
      code: DIRECT_POOL_SCHOOL_CODE,
    });
    assert.equal(reservedInd.ok, false);
    if (!reservedInd.ok) {
      assert.equal(reservedInd.errorCode, 'RESERVED_SYSTEM_CODE');
    }

    const reservedHq = await registerAdminSchoolAction({
      name: 'Spoofed HQ',
      code: MUALIM_HQ_SCHOOL_CODE,
    });
    assert.equal(reservedHq.ok, false);
    if (!reservedHq.ok) {
      assert.equal(reservedHq.errorCode, 'RESERVED_SYSTEM_CODE');
    }

    const duplicateRes = await registerAdminSchoolAction({
      name: 'Duplicate Campus',
      code: 'LGS-JT',
    });
    assert.equal(duplicateRes.ok, false);
    if (!duplicateRes.ok) {
      assert.equal(duplicateRes.errorCode, 'DUPLICATE_SCHOOL_CODE');
    }

    // 4. Pause & reactivate school
    const paused = await toggleAdminSchoolActiveAction({
      schoolId: created.school.id,
      isActive: false,
    });
    assert.equal(paused.ok, true);
    assert.equal(storeSchool.isActive, false);

    const reactivated = await toggleAdminSchoolActiveAction({
      schoolId: created.school.id,
      isActive: true,
    });
    assert.equal(reactivated.ok, true);
    assert.equal(storeSchool.isActive, true);

    // 5. Rotate School Lab Setup PIN
    const prevSha = storeSchool.labSetupPinSha256;
    const rotated = await rotateSchoolLabSetupPinAction({
      schoolId: created.school.id,
    });
    assert.equal(rotated.ok, true);
    if (rotated.ok) {
      assert.equal(rotated.schoolCode, 'LGS-JT');
      assert.match(
        rotated.oneTimeLabSetupPin,
        /^LAB-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/
      );
      assert.notEqual(storeSchool.labSetupPinSha256, prevSha);
    }

    // 6. Provision School Teacher & verify dashboard reload reflects updated counts
    const teacherRes = await provisionSchoolTeacherAction({
      schoolId: created.school.id,
      fullName: 'Ms. Ayesha Siddiqa',
      email: 'Ayesha.Siddiqa@lgs.edu.pk',
      password: 'secure-teacher-pass',
      role: 'teacher',
    });
    assert.equal(teacherRes.ok, true);
    if (teacherRes.ok) {
      assert.equal(teacherRes.teacher.email, 'ayesha.siddiqa@lgs.edu.pk');
      assert.equal(teacherRes.teacher.schoolCode, 'LGS-JT');
      assert.equal(teacherRes.teacher.role, 'teacher');
    }

    const adminAuth = await requireSuperAdminActionSession();
    assert.equal(adminAuth.ok, true);
    if (adminAuth.ok) {
      const data = await loadAdminPortalDashboardData(adminAuth.session);
      const lgsRow = data.schools.find((s) => s.code === 'LGS-JT');
      assert.ok(lgsRow);
      assert.equal(lgsRow.teacherCount, 1);
      assert.ok(
        data.teachers.some((t) => t.email === 'ayesha.siddiqa@lgs.edu.pk')
      );
    }
  });

  it('Test 3 — Mualim Staff Provisioning & Self-Lockout Protection', async () => {
    resetDevPreviewAdminStore();

    // 1. Provision Mualim Staff account
    const staffRes = await provisionMualimStaffAction({
      fullName: 'Zainab Farooq',
      email: 'Zainab.Farooq@mualim.app',
      password: 'mualim-staff-password',
    });
    assert.equal(staffRes.ok, true);
    if (!staffRes.ok) return;

    assert.equal(staffRes.staff.role, 'mualim_staff');
    assert.equal(staffRes.staff.email, 'zainab.farooq@mualim.app');

    // 2. Strictly block self-removal of signed-in Super Admin
    const selfRemoval = await removeMualimStaffAction({
      targetUserId: 'dev-preview-super-admin',
    });
    assert.equal(selfRemoval.ok, false);
    if (!selfRemoval.ok) {
      assert.equal(selfRemoval.errorCode, 'CANNOT_REMOVE_SELF');
    }

    // 3. Cleanly remove provisioned Mualim Staff member
    const removed = await removeMualimStaffAction({
      targetUserId: staffRes.staff.userId,
    });
    assert.equal(removed.ok, true);
    assert.equal(
      getDevPreviewAdminStore().mualimStaff.some(
        (m) => m.userId === staffRes.staff.userId
      ),
      false
    );
  });

  it('Test 4 — Independent Learner 15-Day Trial Math & PKR 5,000 Monthly Subscription Lifecycle', async () => {
    const fixedNowMs = Date.parse('2026-07-01T12:00:00.000Z');
    const dayMs = 24 * 60 * 60 * 1000;

    // 1. Pure effective-state math across Day 1, Day 16, and active subscription
    const day1 = computeIndependentLearnerEffectiveState({
      trialStartedAt: new Date(fixedNowMs).toISOString(),
      trialEndsAt: new Date(fixedNowMs + 15 * dayMs).toISOString(),
      subscriptionStatus: 'trialing',
      currentPeriodEnd: null,
      nowMs: fixedNowMs,
    });
    assert.equal(day1.effectiveTier, 'trial_active');
    assert.equal(day1.trialDaysRemaining, 15);

    const day16 = computeIndependentLearnerEffectiveState({
      trialStartedAt: new Date(fixedNowMs - 16 * dayMs).toISOString(),
      trialEndsAt: new Date(fixedNowMs - 1 * dayMs).toISOString(),
      subscriptionStatus: 'trialing',
      currentPeriodEnd: null,
      nowMs: fixedNowMs,
    });
    assert.equal(day16.effectiveTier, 'post_trial_unit1_only');
    assert.equal(day16.trialDaysRemaining, 0);

    const activeSubState = computeIndependentLearnerEffectiveState({
      trialStartedAt: new Date(fixedNowMs - 40 * dayMs).toISOString(),
      trialEndsAt: new Date(fixedNowMs - 25 * dayMs).toISOString(),
      subscriptionStatus: 'active',
      currentPeriodEnd: new Date(fixedNowMs + 30 * dayMs).toISOString(),
      nowMs: fixedNowMs,
    });
    assert.equal(activeSubState.effectiveTier, 'monthly_subscribed');

    // 2. End-to-end subscription lifecycle mutations on post-trial learner
    resetDevPreviewAdminStore();

    const activated1 = await activateIndependentMonthlySubscriptionAction({
      userId: 'dev-ind-post-trial',
      durationDays: 30,
      billingNotes: 'Easypaisa ref #1042',
    });
    assert.equal(activated1.ok, true);
    if (!activated1.ok) return;

    assert.equal(activated1.learner.effectiveTier, 'monthly_subscribed');
    assert.equal(activated1.learner.subscriptionStatus, 'active');
    assert.equal(
      activated1.learner.monthlyPricePkr,
      INDEPENDENT_MONTHLY_PRICE_PKR
    );
    assert.equal(activated1.learner.billingNotes, 'Easypaisa ref #1042');
    assert.ok(activated1.learner.currentPeriodEnd);
    const firstEndMs = Date.parse(activated1.learner.currentPeriodEnd);

    // Cumulative renewal extends from existing currentPeriodEnd (+30 more days)
    const activated2 = await activateIndependentMonthlySubscriptionAction({
      userId: 'dev-ind-post-trial',
      durationDays: 30,
    });
    assert.equal(activated2.ok, true);
    if (activated2.ok && activated2.learner.currentPeriodEnd) {
      const secondEndMs = Date.parse(activated2.learner.currentPeriodEnd);
      const diffDays = Math.round((secondEndMs - firstEndMs) / dayMs);
      assert.equal(diffDays, 30);
    }

    // Cancel subscription -> immediately reverts post-trial learner to Unit-1-only
    const cancelled = await cancelIndependentSubscriptionAction({
      userId: 'dev-ind-post-trial',
    });
    assert.equal(cancelled.ok, true);
    if (cancelled.ok) {
      assert.equal(cancelled.learner.subscriptionStatus, 'cancelled');
      assert.equal(cancelled.learner.effectiveTier, 'post_trial_unit1_only');
    }

    // +7d trial extension -> immediately re-opens full trial access for 7 days
    const extended = await extendIndependentTrialAction({
      userId: 'dev-ind-post-trial',
      extraDays: 7,
    });
    assert.equal(extended.ok, true);
    if (extended.ok) {
      assert.equal(extended.learner.effectiveTier, 'trial_active');
      assert.equal(extended.learner.trialDaysRemaining, 7);
    }
  });

  it('Test 5 — Strictly Admin-Only Personal Device Reset (UNBOUND_RESET_DEVICE_SHA256 + resetCount Increment) & Lab PC Revocation', async () => {
    resetDevPreviewAdminStore();

    assert.equal(UNBOUND_RESET_DEVICE_SHA256, '0'.repeat(64));
    assert.match(UNBOUND_RESET_DEVICE_SHA256, /^[0-9a-f]{64}$/);

    // First reset: 0 -> 1
    const reset1 = await resetStudentPersonalDeviceAction({
      studentUserId: 'dev-stu-1',
    });
    assert.equal(reset1.ok, true);
    if (!reset1.ok) return;

    assert.equal(reset1.device.isCurrentlyBound, false);
    assert.equal(reset1.device.resetCount, 1);
    assert.ok(reset1.device.lastResetAt);

    const storeDev = getDevPreviewAdminStore().personalDevices.find(
      (d) => d.userId === 'dev-stu-1'
    );
    assert.ok(storeDev);
    assert.equal(storeDev.deviceTokenSha256, UNBOUND_RESET_DEVICE_SHA256);

    // Consecutive reset: 1 -> 2 (preserves & increments resetCount)
    const reset2 = await resetStudentPersonalDeviceAction({
      studentUserId: 'dev-stu-1',
    });
    assert.equal(reset2.ok, true);
    if (reset2.ok) {
      assert.equal(reset2.device.resetCount, 2);
      assert.equal(reset2.device.isCurrentlyBound, false);
    }

    // Lab PC revocation
    const revoked = await revokeSchoolLabWorkstationAction({
      workstationId: 'dev-lab-pc-1',
    });
    assert.equal(revoked.ok, true);
    if (revoked.ok) {
      assert.ok(revoked.revokedAt);
    }
    const storeStation = getDevPreviewAdminStore().labWorkstations.find(
      (w) => w.id === 'dev-lab-pc-1'
    );
    assert.ok(storeStation?.revokedAt);

    // Strictly ZERO personal-device reset actions anywhere in /teacher surfaces
    const teacherFiles = [
      'src/components/features/teacher/TeacherAnalyticsClient.tsx',
      'src/components/features/commercial/CoordinatorLicenseVoucherPanel.tsx',
      'src/lib/teacher/loader.ts',
      'src/lib/teacher/analytics.ts',
    ];
    for (const rel of teacherFiles) {
      const src = readRepoFile(rel);
      assert.doesNotMatch(
        src,
        /resetStudentPersonalDeviceAction|UNBOUND_RESET_DEVICE_SHA256|student_personal_devices/,
        `${rel} must contain ZERO personal-device reset logic`
      );
    }
  });

  it('Test 6 — UI, Stylesheet Budget & Hygiene Audit (4 Tabs, Zero h3/style/Lab Teacher/Cobalt/Purple, Untouched globals.css)', () => {
    const clientSrc = readRepoFile(
      'src/components/features/admin/AdminPortalClient.tsx'
    );
    const pageSrc = readRepoFile('src/app/admin/page.tsx');

    // 1. All 4 tabs + operational controls present
    for (const expectedToken of [
      'Schools & Teachers',
      'Mualim Staff',
      'Independent Learners (PKR 5,000/mo)',
      'Personal Devices & Lab PCs',
      'Sign Out',
      'Register New School',
      'Register Teacher',
      'Rotate Lab PIN',
      'Activate +30d (PKR 5,000)',
      '+7d Trial',
      'Cancel Sub',
      'Reset Personal Device',
      'Revoke Lab PC',
    ]) {
      assert.ok(
        clientSrc.includes(expectedToken),
        `AdminPortalClient.tsx missing expected UI text: ${expectedToken}`
      );
    }

    assert.match(pageSrc, /requireSuperAdminPageSession\(\)/);
    assert.match(pageSrc, /loadAdminPortalDashboardData\(/);
    assert.match(pageSrc, /<AdminPortalClient\b/);

    // 2. Zero forbidden UI patterns across AdminPortalClient & admin/page.tsx
    const forbiddenHexPattern = new RegExp(
      '#(?:' +
        [
          '1D4ED8',
          '2563EB',
          '3B82F6',
          '60A5FA',
          '7C3AED',
          '8B5CF6',
          '9333EA',
          '6366F1',
          '4F46E5',
        ].join('|') +
        ')\\b',
      'i'
    );
    const forbiddenH3Pattern = new RegExp('<' + 'h3[\\s>]', 'i');
    const forbiddenInlineStylePattern = /style=\{\{/;

    for (const [label, src] of [
      ['AdminPortalClient.tsx', clientSrc],
      ['src/app/admin/page.tsx', pageSrc],
    ] as const) {
      assert.doesNotMatch(
        src,
        forbiddenH3Pattern,
        `${label} must contain zero h3 tags`
      );
      assert.doesNotMatch(
        src,
        forbiddenInlineStylePattern,
        `${label} must contain zero inline style={{...}} objects`
      );
      assert.doesNotMatch(
        src,
        forbiddenHexPattern,
        `${label} must contain zero Cobalt/purple hex tokens`
      );
      assert.doesNotMatch(
        src,
        /Lab Teacher/i,
        `${label} must not use "Lab Teacher"`
      );
    }

    // 3. globals.css untouched and under budget
    const globalsDiff = execSync(
      'git status --porcelain -- src/app/globals.css',
      { encoding: 'utf8' }
    ).trim();
    assert.equal(globalsDiff, '', 'src/app/globals.css must remain untouched');

    const globalsCss = readRepoFile('src/app/globals.css');
    assert.ok(globalsCss.split('\n').length < 14450);
    assert.equal(
      (globalsCss.match(/\{/g) ?? []).length,
      (globalsCss.match(/\}/g) ?? []).length
    );

    // 4. commercial.css balanced braces, >= 12px font floor & zero Cobalt/purple
    const commercialCss = readRepoFile('src/app/(public)/commercial.css');
    assert.equal(
      (commercialCss.match(/\{/g) ?? []).length,
      (commercialCss.match(/\}/g) ?? []).length,
      'commercial.css must have balanced braces'
    );
    assert.doesNotMatch(
      commercialCss,
      forbiddenHexPattern,
      'commercial.css must contain zero Cobalt/purple hex tokens'
    );
    for (const match of commercialCss.matchAll(
      /font-size\s*:\s*([0-9.]+)(px|rem)/gi
    )) {
      const value = Number(match[1]);
      const unit = (match[2] ?? '').toLowerCase();
      if (unit === 'px') {
        assert.ok(value >= 12, `Sub-12px font in commercial.css: ${match[0]}`);
      }
      if (unit === 'rem') {
        assert.ok(
          value >= 0.75,
          `Sub-0.75rem font in commercial.css: ${match[0]}`
        );
      }
    }
  });
});
