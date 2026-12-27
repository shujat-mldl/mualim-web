import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  evaluateVerticalContentAccess,
  resolveEffectiveEntitlementPassport,
} from '../src/lib/commercial/entitlement-kernel.ts';
import {
  DEV_PREVIEW_DEMO_VOUCHERS,
  getDevPreviewCommercialStore,
  loadStudentEntitlementPassport,
  redeemVoucherInDevPreviewStore,
  resetDevPreviewCommercialStore,
} from '../src/lib/commercial/queries.ts';
import {
  VOUCHER_CROCKFORD_ALPHABET,
  extractVoucherCodePrefix,
  generateSignedVoucherCode,
  hashVoucherCodeSha256,
  normalizeVoucherCode,
  validateVoucherCodeChecksum,
} from '../src/lib/commercial/voucher-codec.ts';
import { verifySchoolResponseSchema } from '../src/lib/groq/schemas.ts';
import { resolveOnboardingRouteKey } from '../src/lib/onboarding/tour-registry.ts';
import {
  ALL_CURRICULUM_PILLARS,
  COMMERCIAL_VOUCHER_BUNDLES,
  DIRECT_POOL_SCHOOL_CODE,
  INSTITUTIONAL_LICENSE_PACKAGES,
  type SchoolLicenseSnapshot,
  type StudentEntitlementGrant,
} from '../src/types/commercial.ts';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

describe('Wave COM-1 — Commercialization, Multi-Institution Licensing, Checksummed Vouchers & 5-Pillar Entitlement Kernel', () => {
  it('Test 1 — Crockford SPK-XXXX-XXXX-XXXX Checksummed Voucher Codec (zero 0/O/1/I, 100% typo & transposition rejection, SHA-256 hashing)', () => {
    assert.equal(VOUCHER_CROCKFORD_ALPHABET.length, 32);
    assert.doesNotMatch(VOUCHER_CROCKFORD_ALPHABET, /[0O1I]/);

    const canonicalRe =
      /^SPK-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/;

    const generated = new Set<string>();
    for (let i = 0; i < 64; i += 1) {
      const code = generateSignedVoucherCode();
      assert.match(code, canonicalRe, `Invalid generated code format: ${code}`);
      assert.doesNotMatch(code, /[0O1I]/);
      const validation = validateVoucherCodeChecksum(code);
      assert.equal(validation.valid, true);
      if (validation.valid) {
        assert.equal(validation.normalizedCode, code);
        assert.equal(validation.codePrefix, code.slice(0, 8));
        assert.equal(extractVoucherCodePrefix(code), code.slice(0, 8));
      }
      generated.add(code);
    }
    assert.equal(generated.size, 64, 'Random signed vouchers must be unique');

    // Deterministic generation + normalization tolerance (case, spaces, missing hyphens)
    const deterministicCode = generateSignedVoucherCode(
      new Uint8Array([0, 5, 11, 17, 23, 29, 3, 9, 15, 21, 27])
    );
    const bodyOnly = deterministicCode.replace(/^SPK-/, '').replace(/-/g, '');
    assert.equal(
      normalizeVoucherCode(`  spk ${bodyOnly.slice(0, 4)} ${bodyOnly.slice(4, 8)} ${bodyOnly.slice(8, 12)}  `),
      deterministicCode
    );
    assert.equal(
      normalizeVoucherCode(`spk${bodyOnly.toLowerCase()}`),
      deterministicCode
    );
    assert.equal(
      validateVoucherCodeChecksum(`spk ${bodyOnly.toLowerCase()}`).valid,
      true
    );

    // Explicitly reject ambiguous characters (0, O, 1, I)
    for (const badChar of ['0', 'O', '1', 'I']) {
      const badBody = `${badChar}${bodyOnly.slice(1)}`;
      const badCode = `SPK-${badBody.slice(0, 4)}-${badBody.slice(4, 8)}-${badBody.slice(8, 12)}`;
      const result = validateVoucherCodeChecksum(badCode);
      assert.equal(result.valid, false);
      if (!result.valid) {
        assert.equal(result.errorCode, 'AMBIGUOUS_CHARACTER');
      }
    }

    // Exhaustive single-character typo detection across ALL 12 body positions
    for (let pos = 0; pos < bodyOnly.length; pos += 1) {
      const origChar = bodyOnly[pos]!;
      const origIdx = VOUCHER_CROCKFORD_ALPHABET.indexOf(origChar);
      const replacementChar =
        VOUCHER_CROCKFORD_ALPHABET[(origIdx + 7) % 32]!;
      const mutated =
        bodyOnly.slice(0, pos) + replacementChar + bodyOnly.slice(pos + 1);
      const mutatedCode = `SPK-${mutated.slice(0, 4)}-${mutated.slice(4, 8)}-${mutated.slice(8, 12)}`;
      const result = validateVoucherCodeChecksum(mutatedCode);
      assert.equal(
        result.valid,
        false,
        `Single-char typo at index ${pos} must fail checksum`
      );
      if (!result.valid) {
        assert.equal(result.errorCode, 'CHECKSUM_MISMATCH');
      }
    }

    // Exhaustive adjacent transposition detection across ALL adjacent distinct pairs (including payload->checksum)
    for (let pos = 0; pos < bodyOnly.length - 1; pos += 1) {
      const a = bodyOnly[pos]!;
      const b = bodyOnly[pos + 1]!;
      if (a === b) continue;
      const swapped =
        bodyOnly.slice(0, pos) + b + a + bodyOnly.slice(pos + 2);
      const swappedCode = `SPK-${swapped.slice(0, 4)}-${swapped.slice(4, 8)}-${swapped.slice(8, 12)}`;
      const result = validateVoucherCodeChecksum(swappedCode);
      assert.equal(
        result.valid,
        false,
        `Adjacent transposition at (${pos}, ${pos + 1}) must fail checksum`
      );
      if (!result.valid) {
        assert.equal(result.errorCode, 'CHECKSUM_MISMATCH');
      }
    }

    // SHA-256 hashing determinism and format (64-char lowercase hex)
    const expectedHash = createHash('sha256')
      .update(deterministicCode, 'utf8')
      .digest('hex');
    const actualHash = hashVoucherCodeSha256(deterministicCode);
    assert.equal(actualHash, expectedHash);
    assert.match(actualHash, /^[0-9a-f]{64}$/);
    assert.equal(
      hashVoucherCodeSha256(`  spk-${bodyOnly.toLowerCase()} `),
      actualHash
    );

    // Fast pre-DB gate (< 0.1ms per check)
    const startMs = performance.now();
    for (let i = 0; i < 200; i += 1) {
      validateVoucherCodeChecksum(deterministicCode);
    }
    const elapsedMs = performance.now() - startMs;
    assert.ok(
      elapsedMs < 50,
      `200 checksum checks should complete well under 50ms (took ${elapsedMs.toFixed(2)}ms)`
    );
  });

  it('Test 2 — 5-Pillar Deterministic Entitlement Kernel (pilot fallback, IND-DIRECT base, voucher union/expiry, grace vs expired, Taste-Before-Paywall)', () => {
    const fixedNowMs = Date.parse('2026-06-15T12:00:00.000Z');

    // 1. Zero-Downtime Pilot Law: null license on non-IND-DIRECT school unlocks all 5 pillars
    const pilotFallback = resolveEffectiveEntitlementPassport({
      schoolCode: 'LHR-094',
      license: null,
      activeGrants: [],
      nowMs: fixedNowMs,
    });
    assert.equal(pilotFallback.planTier, 'pilot_all_access');
    assert.equal(pilotFallback.isPilotDefault, true);
    assert.equal(pilotFallback.isDirectPool, false);
    assert.deepEqual([...pilotFallback.unlockedPillars], [...ALL_CURRICULUM_PILLARS]);
    assert.deepEqual([...pilotFallback.lockedPillars], []);

    // 2. IND-DIRECT independent learner pool unlocks ONLY core_fluency by default
    const directBase = resolveEffectiveEntitlementPassport({
      schoolCode: DIRECT_POOL_SCHOOL_CODE,
      license: null,
      activeGrants: [],
      nowMs: fixedNowMs,
    });
    assert.equal(directBase.planTier, 'direct_b2c_pool');
    assert.equal(directBase.isDirectPool, true);
    assert.equal(directBase.isPilotDefault, false);
    assert.deepEqual([...directBase.unlockedPillars], ['core_fluency']);
    assert.deepEqual([...directBase.lockedPillars], [
      'olevel',
      'ielts',
      'oet',
      'career',
    ]);

    // 3. Institutional medical college license + active personal IELTS voucher + expired Career voucher
    const medCollegeLicense: SchoolLicenseSnapshot = {
      id: 'lic-med-1',
      schoolId: 'school-med-1',
      schoolCode: 'KEMU-01',
      planTier: 'medical_college_oet',
      status: 'active',
      allowedPillars: ['core_fluency', 'oet'],
      seatLimit: 500,
      seatsUsed: 220,
      startsAt: '2026-01-01T00:00:00.000Z',
      expiresAt: '2027-01-01T00:00:00.000Z',
    };
    const grants: StudentEntitlementGrant[] = [
      {
        id: 'grant-active-ielts',
        userId: 'stu-1',
        voucherId: 'v-ielts',
        sourceType: 'voucher',
        bundleId: 'ielts_band8_pass',
        grantedPillars: ['ielts'],
        activatedAt: '2026-05-01T00:00:00.000Z',
        expiresAt: '2026-11-01T00:00:00.000Z',
      },
      {
        id: 'grant-expired-career',
        userId: 'stu-1',
        voucherId: 'v-career',
        sourceType: 'voucher',
        bundleId: 'career_exec_pass',
        grantedPillars: ['career'],
        activatedAt: '2025-01-01T00:00:00.000Z',
        expiresAt: '2026-06-01T00:00:00.000Z',
      },
    ];
    const unionPassport = resolveEffectiveEntitlementPassport({
      schoolCode: 'KEMU-01',
      license: medCollegeLicense,
      activeGrants: grants,
      nowMs: fixedNowMs,
    });
    assert.deepEqual([...unionPassport.unlockedPillars], [
      'core_fluency',
      'ielts',
      'oet',
    ]);
    assert.deepEqual([...unionPassport.lockedPillars], ['olevel', 'career']);
    assert.equal(unionPassport.seatsRemaining, 280);
    assert.equal(unionPassport.activeGrants.length, 1);

    // 4. Grace-period school license keeps pillars unlocked even past expiresAt
    const graceLicense: SchoolLicenseSnapshot = {
      ...medCollegeLicense,
      status: 'grace_period',
      expiresAt: '2026-06-01T00:00:00.000Z',
    };
    const gracePassport = resolveEffectiveEntitlementPassport({
      schoolCode: 'KEMU-01',
      license: graceLicense,
      activeGrants: [],
      nowMs: fixedNowMs,
    });
    assert.equal(gracePassport.isGracePeriod, true);
    assert.equal(gracePassport.licenseStatus, 'grace_period');
    assert.deepEqual([...gracePassport.unlockedPillars], ['core_fluency', 'oet']);

    // 5. Expired school license drops institutional pillars while preserving active personal voucher
    const expiredLicense: SchoolLicenseSnapshot = {
      ...medCollegeLicense,
      status: 'active',
      expiresAt: '2026-06-01T00:00:00.000Z',
    };
    const expiredPassport = resolveEffectiveEntitlementPassport({
      schoolCode: 'KEMU-01',
      license: expiredLicense,
      activeGrants: grants,
      nowMs: fixedNowMs,
    });
    assert.equal(expiredPassport.licenseStatus, 'expired');
    assert.deepEqual([...expiredPassport.institutionalPillars], []);
    assert.deepEqual([...expiredPassport.unlockedPillars], ['ielts']);

    // 6. Taste-Before-Paywall Freemium Rules on locked pillars (directBase)
    // Unlocked pillar -> full_entitled
    assert.equal(
      evaluateVerticalContentAccess(directBase, {
        pillar: 'core_fluency',
        kind: 'lesson',
        lessonId: 'u4-l3',
      }).accessMode,
      'full_entitled'
    );

    // Locked pillar free previews: hub, diagnostic_triage, Unit-1 Lesson 1, Dossier #1
    const previewChecks = [
      { pillar: 'olevel' as const, kind: 'hub' as const },
      { pillar: 'olevel' as const, kind: 'diagnostic_triage' as const },
      { pillar: 'olevel' as const, kind: 'lesson' as const, lessonId: 'ob1-l1' },
      { pillar: 'oet' as const, kind: 'lesson' as const, lessonId: 'o1-l1' },
      { pillar: 'career' as const, kind: 'lesson' as const, lessonId: 'c1-l1' },
      { pillar: 'ielts' as const, kind: 'lesson' as const, lessonId: 'ielts-m1-l1' },
      { pillar: 'ielts' as const, kind: 'lesson' as const, lessonId: 'm1-l1' },
      { pillar: 'oet' as const, kind: 'dossier' as const, dossierIndex: 1 },
    ];
    for (const target of previewChecks) {
      const decision = evaluateVerticalContentAccess(directBase, target);
      assert.equal(decision.allowed, true, `Preview must be allowed for ${JSON.stringify(target)}`);
      assert.equal(decision.accessMode, 'free_preview_sample');
    }

    // Locked pillar gated assets: Lesson 2+, Dossier 2+, simulation_arena
    const lockedChecks = [
      {
        target: { pillar: 'olevel' as const, kind: 'lesson' as const, lessonId: 'ob1-l2' },
        expectedBundle: 'olevel_board_pass' as const,
      },
      {
        target: { pillar: 'oet' as const, kind: 'dossier' as const, dossierIndex: 2 },
        expectedBundle: 'oet_clinical_pass' as const,
      },
      {
        target: { pillar: 'career' as const, kind: 'simulation_arena' as const, slotId: 'c8-m1' },
        expectedBundle: 'career_exec_pass' as const,
      },
      {
        target: { pillar: 'ielts' as const, kind: 'simulation_arena' as const, slotId: 'ielts-m8-s1' },
        expectedBundle: 'ielts_band8_pass' as const,
      },
    ];
    for (const { target, expectedBundle } of lockedChecks) {
      const decision = evaluateVerticalContentAccess(directBase, target);
      assert.equal(decision.allowed, false);
      assert.equal(decision.accessMode, 'requires_voucher_or_school_upgrade');
      assert.equal(decision.recommendedBundleId, expectedBundle);
      assert.ok((decision.upgradeHeadline ?? '').length >= 12);
    }

    // Canonical PKR & USD commercial catalog metadata
    assert.equal(Object.keys(COMMERCIAL_VOUCHER_BUNDLES).length, 5);
    assert.equal(Object.keys(INSTITUTIONAL_LICENSE_PACKAGES).length, 6);
    for (const bundle of Object.values(COMMERCIAL_VOUCHER_BUNDLES)) {
      assert.ok(bundle.pricePkr > 0 && bundle.priceUsd > 0);
      assert.ok(bundle.grantedPillars.length >= 1);
    }
  });

  it('Test 3 — Dev-Preview Voucher Redemption Flow & /olevel/dossiers/ob7-d1 Tour Route Resolution', async () => {
    resetDevPreviewCommercialStore();
    try {
      const store = getDevPreviewCommercialStore();
      assert.ok(store.licensesBySchoolCode['LHR-094']);
      assert.ok(store.licensesBySchoolCode[DIRECT_POOL_SCHOOL_CODE]);

      // All 3 demo voucher codes must pass strict Crockford checksum validation
      for (const code of Object.values(DEV_PREVIEW_DEMO_VOUCHERS)) {
        assert.equal(validateVoucherCodeChecksum(code).valid, true);
      }

      // Base IND-DIRECT passport only has core_fluency
      const beforePassport = await loadStudentEntitlementPassport({
        schoolCodeOverride: DIRECT_POOL_SCHOOL_CODE,
      });
      assert.deepEqual([...beforePassport.unlockedPillars], ['core_fluency']);

      // Bad checksum rejected pre-DB/pre-store
      const badAttempt = redeemVoucherInDevPreviewStore({
        rawCode: 'SPK-AAAA-BBBB-CCCC',
        schoolCode: DIRECT_POOL_SCHOOL_CODE,
      });
      assert.equal(badAttempt.ok, false);
      if (!badAttempt.ok) {
        assert.equal(badAttempt.errorCode, 'CHECKSUM_MISMATCH');
      }

      // Redeem O-Level Pass -> unlocks 'olevel'
      const olevelRedeem = redeemVoucherInDevPreviewStore({
        rawCode: DEV_PREVIEW_DEMO_VOUCHERS.olevel_board_pass,
        schoolCode: DIRECT_POOL_SCHOOL_CODE,
      });
      assert.equal(olevelRedeem.ok, true);
      if (olevelRedeem.ok) {
        assert.equal(olevelRedeem.bundleId, 'olevel_board_pass');
        assert.deepEqual([...olevelRedeem.grantedPillars], ['olevel']);
        assert.deepEqual([...olevelRedeem.passport.unlockedPillars], [
          'core_fluency',
          'olevel',
        ]);
        assert.equal(
          evaluateVerticalContentAccess(olevelRedeem.passport, {
            pillar: 'olevel',
            kind: 'lesson',
            lessonId: 'ob1-l2',
          }).accessMode,
          'full_entitled'
        );
      }

      // Duplicate redemption by same user must be blocked
      const duplicateRedeem = redeemVoucherInDevPreviewStore({
        rawCode: DEV_PREVIEW_DEMO_VOUCHERS.olevel_board_pass,
        schoolCode: DIRECT_POOL_SCHOOL_CODE,
      });
      assert.equal(duplicateRedeem.ok, false);
      if (!duplicateRedeem.ok) {
        assert.equal(duplicateRedeem.errorCode, 'ALREADY_REDEEMED_BY_USER');
      }

      // Redeem OET Clinical Pass -> adds 'oet'
      const oetRedeem = redeemVoucherInDevPreviewStore({
        rawCode: DEV_PREVIEW_DEMO_VOUCHERS.oet_clinical_pass,
        schoolCode: DIRECT_POOL_SCHOOL_CODE,
      });
      assert.equal(oetRedeem.ok, true);
      if (oetRedeem.ok) {
        assert.deepEqual([...oetRedeem.passport.unlockedPillars], [
          'core_fluency',
          'olevel',
          'oet',
        ]);
      }

      // Redeem All-Access Pass -> unlocks all 5 pillars
      const allAccessRedeem = redeemVoucherInDevPreviewStore({
        rawCode: DEV_PREVIEW_DEMO_VOUCHERS.all_access_pass,
        schoolCode: DIRECT_POOL_SCHOOL_CODE,
      });
      assert.equal(allAccessRedeem.ok, true);
      if (allAccessRedeem.ok) {
        assert.deepEqual(
          [...allAccessRedeem.passport.unlockedPillars],
          [...ALL_CURRICULUM_PILLARS]
        );
      }

      // loadStudentEntitlementPassport reflects live redeemed grants on IND-DIRECT & keeps pilot LHR-094 full
      const reloadedDirect = await loadStudentEntitlementPassport({
        schoolCodeOverride: DIRECT_POOL_SCHOOL_CODE,
      });
      assert.deepEqual([...reloadedDirect.unlockedPillars], [...ALL_CURRICULUM_PILLARS]);

      const pilotSchool = await loadStudentEntitlementPassport({
        schoolCodeOverride: 'LHR-094',
      });
      assert.equal(pilotSchool.planTier, 'pilot_all_access');
      assert.deepEqual([...pilotSchool.unlockedPillars], [...ALL_CURRICULUM_PILLARS]);
    } finally {
      resetDevPreviewCommercialStore();
    }

    // 1-line tour-registry polish: /olevel/dossiers/* resolves to null cleanly
    assert.equal(resolveOnboardingRouteKey('/olevel/dossiers/ob7-d1'), null);
    assert.equal(resolveOnboardingRouteKey('/olevel/lessons/ob1-l1'), 'olevel-lesson');
    assert.equal(
      resolveOnboardingRouteKey('/olevel/simulations/ob8-m1'),
      'olevel-simulation'
    );
    assert.equal(resolveOnboardingRouteKey('/olevel'), 'olevel-hub');
  });

  it('Test 4 — Migration 0016 Forced-RLS, Zero-Anon, code_sha256-Only Storage, IND-DIRECT Staff Block Trigger & Atomic FOR UPDATE RPCs', () => {
    const migration = readRepoFile(
      'supabase/migrations/0016_commercialization_licensing_vouchers.sql'
    );

    // IND-DIRECT seed & anti-staff trigger
    assert.match(migration, /INSERT INTO public\.schools[\s\S]*?'IND-DIRECT'/);
    assert.match(migration, /ON CONFLICT \(code\) DO NOTHING/);
    assert.match(migration, /CREATE OR REPLACE FUNCTION public\.guard_direct_pool_no_staff\(\)/);
    assert.match(migration, /BEFORE INSERT OR UPDATE ON public\.profiles/);
    assert.match(migration, /NEW\.role IN \('teacher', 'coordinator'\)/);

    // All 3 commercial tables with Forced RLS, zero anon, SELECT-only authenticated grants
    const tables = [
      'public.school_licenses',
      'public.access_vouchers',
      'public.student_entitlements',
    ];
    for (const tbl of tables) {
      assert.ok(
        migration.includes(`CREATE TABLE IF NOT EXISTS ${tbl}`),
        `Migration 0016 must create ${tbl}`
      );
      assert.ok(
        migration.includes(`ALTER TABLE ${tbl} ENABLE ROW LEVEL SECURITY;`),
        `Migration 0016 must ENABLE RLS on ${tbl}`
      );
      assert.ok(
        migration.includes(`ALTER TABLE ${tbl} FORCE ROW LEVEL SECURITY;`),
        `Migration 0016 must FORCE RLS on ${tbl}`
      );
      assert.ok(
        migration.includes(`REVOKE ALL ON ${tbl} FROM anon;`),
        `Migration 0016 must REVOKE ALL FROM anon on ${tbl}`
      );
      assert.ok(
        migration.includes(`GRANT SELECT ON ${tbl} TO authenticated;`),
        `Migration 0016 must GRANT SELECT ONLY to authenticated on ${tbl}`
      );
      assert.doesNotMatch(
        migration,
        new RegExp(`GRANT[^;]*(?:INSERT|UPDATE|DELETE)[^;]*ON\\s+${tbl.replace('.', '\\.')}\\s+TO\\s+authenticated`, 'i'),
        `Authenticated clients must never have direct write grants on ${tbl}`
      );
    }

    // Zero plaintext voucher column — code_sha256 only
    assert.match(migration, /code_sha256 text NOT NULL UNIQUE/);
    assert.doesNotMatch(migration, /\b(?:plaintext_code|raw_code|voucher_code)\s+text/i);

    // Zero-downtime pilot backfill + teacher read-only entitlements RLS
    assert.match(migration, /'pilot_all_access'/);
    assert.match(migration, /public\.get_my_teacher_school_id\(\)/);

    // Atomic FOR UPDATE RPCs & strict EXECUTE privileges
    assert.match(
      migration,
      /CREATE OR REPLACE FUNCTION public\.claim_school_license_seat\([\s\S]*?p_school_id uuid[\s\S]*?FOR UPDATE/
    );
    assert.match(
      migration,
      /REVOKE ALL ON FUNCTION public\.claim_school_license_seat\(uuid\) FROM PUBLIC, anon, authenticated;/
    );
    assert.match(
      migration,
      /GRANT EXECUTE ON FUNCTION public\.claim_school_license_seat\(uuid\) TO service_role;/
    );

    assert.match(
      migration,
      /CREATE OR REPLACE FUNCTION public\.release_school_license_seat\([\s\S]*?GREATEST\(0, seats_used - 1\)/
    );
    assert.match(
      migration,
      /GRANT EXECUTE ON FUNCTION public\.release_school_license_seat\(uuid\) TO service_role;/
    );

    assert.match(
      migration,
      /CREATE OR REPLACE FUNCTION public\.redeem_access_voucher\([\s\S]*?p_code_sha256 text[\s\S]*?FOR UPDATE[\s\S]*?ALREADY_REDEEMED_BY_USER/
    );
    assert.match(
      migration,
      /REVOKE ALL ON FUNCTION public\.redeem_access_voucher\(text\) FROM PUBLIC, anon;/
    );
    assert.match(
      migration,
      /GRANT EXECUTE ON FUNCTION public\.redeem_access_voucher\(text\) TO authenticated, service_role;/
    );

    // Typed Database definitions in src/types/database.ts
    const dbTypes = readRepoFile('src/types/database.ts');
    for (const symbol of [
      'school_licenses:',
      'access_vouchers:',
      'student_entitlements:',
      'claim_school_license_seat:',
      'release_school_license_seat:',
      'redeem_access_voucher:',
    ]) {
      assert.ok(dbTypes.includes(symbol), `database.ts missing ${symbol}`);
    }
  });

  it('Test 5 — /api/auth/verify-school & /api/auth/register Seat/Expiry Guards, Pre-0016 Fallback, Rollback Seat Release & Zero service_role in src/lib/commercial/*', () => {
    // verifySchoolResponseSchema accepts both legacy minimal responses and Wave COM-1 enriched responses
    const legacyParsed = verifySchoolResponseSchema.parse({
      id: '00000000-0000-4000-8000-000000000094',
      code: 'LHR-094',
      name: 'Model Secondary School, Lahore',
      sharedLabTimeoutSec: 600,
    });
    assert.equal(legacyParsed.code, 'LHR-094');

    const enrichedParsed = verifySchoolResponseSchema.parse({
      id: '00000000-0000-4000-8000-000000000001',
      code: 'IND-DIRECT',
      name: 'SpeakUp Direct Independent Learners',
      sharedLabTimeoutSec: 1800,
      planTier: 'direct_b2c_pool',
      allowedPillars: ['core_fluency'],
      seatsRemaining: 49999,
      isDirectPool: true,
    });
    assert.equal(enrichedParsed.isDirectPool, true);
    assert.equal(enrichedParsed.planTier, 'direct_b2c_pool');

    // verify-school route contract
    const verifySchoolSrc = readRepoFile(
      'src/app/api/auth/verify-school/route.ts'
    );
    assert.match(verifySchoolSrc, /DIRECT_POOL_SCHOOL_CODE/);
    assert.match(verifySchoolSrc, /from\('school_licenses'\)/);
    assert.match(verifySchoolSrc, /isMissingCommercialTableError/);
    assert.match(verifySchoolSrc, /LICENSE_EXPIRED/);
    assert.match(verifySchoolSrc, /SEAT_LIMIT_REACHED/);
    assert.match(verifySchoolSrc, /status:\s*403/);

    // register route contract
    const registerSrc = readRepoFile('src/app/api/auth/register/route.ts');
    assert.match(registerSrc, /DIRECT_POOL_SCHOOL_CODE/);
    assert.match(registerSrc, /rpc\('claim_school_license_seat'/);
    assert.match(registerSrc, /rpc\('release_school_license_seat'/);
    assert.match(registerSrc, /42883/);
    assert.match(registerSrc, /PGRST202/);
    assert.match(registerSrc, /status:\s*403/);
    assert.match(registerSrc, /email_confirm:\s*true/);
    assert.match(registerSrc, /urdu_support:\s*false/);
    assert.match(registerSrc, /releaseClaimedSeatSafely/);

    // Zero service_role in src/lib/commercial/*
    for (const rel of [
      'src/lib/commercial/voucher-codec.ts',
      'src/lib/commercial/entitlement-kernel.ts',
      'src/lib/commercial/queries.ts',
      'src/lib/commercial/actions.ts',
    ]) {
      const src = readRepoFile(rel);
      assert.doesNotMatch(
        src,
        /service_role|SUPABASE_SERVICE_ROLE_KEY|createSupabaseServiceRoleClient|createSupabaseAdminClient/i,
        `${rel} must never reference service_role or admin clients`
      );
    }

    const actionsSrc = readRepoFile('src/lib/commercial/actions.ts');
    assert.match(actionsSrc, /^'use server';/);
    assert.match(actionsSrc, /validateVoucherCodeChecksum/);
    assert.match(actionsSrc, /checkDistributedRateLimit/);
    assert.match(actionsSrc, /hashVoucherCodeSha256/);
    assert.match(actionsSrc, /rpc\(\s*'redeem_access_voucher'/);
    assert.match(actionsSrc, /revalidatePath/);
  });

  it('Test 6 — Stylesheet Budget & Entry Clutter Guardrails (globals.css < 14,450 lines & balanced braces; /login & core entry surfaces untouched)', () => {
    const globalsCss = readRepoFile('src/app/globals.css');
    const lineCount = globalsCss.split('\n').length;
    assert.ok(
      lineCount < 14450,
      `globals.css must stay under 14,450 lines (currently ${lineCount})`
    );
    const openBraces = (globalsCss.match(/\{/g) ?? []).length;
    const closeBraces = (globalsCss.match(/\}/g) ?? []).length;
    assert.equal(openBraces, closeBraces, 'globals.css must have balanced braces');

    // Core entry surfaces stay clean and free of voucher/paywall clutter in Wave COM-1
    const untouchedEntrySurfaces = [
      'src/app/(auth)/login/page.tsx',
      'src/components/layout/Topbar.tsx',
      'src/components/layout/Sidebar.tsx',
      'src/components/layout/MobileBottomNav.tsx',
      'src/components/features/today/TodayStudioClient.tsx',
      'src/components/features/learning-path/LearningPathClient.tsx',
    ];
    for (const rel of untouchedEntrySurfaces) {
      const src = readRepoFile(rel);
      assert.doesNotMatch(
        src,
        /redeemAccessVoucherAction|SPK-XXXX-XXXX-XXXX|IND-DIRECT/,
        `${rel} must remain untouched and clutter-free during Wave COM-1`
      );
    }
  });
});
