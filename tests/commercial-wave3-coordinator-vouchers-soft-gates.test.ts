import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { evaluateVerticalContentAccess } from '../src/lib/commercial/entitlement-kernel.ts';
import {
  DEV_PREVIEW_DEMO_VOUCHERS,
  buildIssuedVouchersCsv,
  getAllowedVoucherBundlesForPillars,
  getDevPreviewCommercialStore,
  issueVoucherBatchInDevPreviewStore,
  loadInstitutionalCommercialSummary,
  loadStudentEntitlementPassport,
  redeemVoucherInDevPreviewStore,
  resetDevPreviewCommercialStore,
  revokeVoucherInDevPreviewStore,
} from '../src/lib/commercial/queries.ts';
import { validateVoucherCodeChecksum } from '../src/lib/commercial/voucher-codec.ts';
import {
  DIRECT_POOL_SCHOOL_CODE,
  type IssuedOneTimeVoucherRow,
} from '../src/types/commercial.ts';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

describe('Wave COM-3 — Coordinator License & Voucher Console + 12-Route Soft Entitlement Upgrade Gates', () => {
  it('Test 1 — Migration 0017 SECURITY DEFINER + Empty search_path + Coordinator/IND-DIRECT/Pillar Guards + access_vouchers Alignment + database.ts RPC Types', () => {
    const migration = readRepoFile(
      'supabase/migrations/0017_coordinator_voucher_issuance_rpcs.sql'
    );

    // 1. Both RPCs exist with SECURITY DEFINER and SET search_path = ''
    assert.match(
      migration,
      /CREATE OR REPLACE FUNCTION public\.issue_school_access_vouchers\([\s\S]*?p_bundle_id text,[\s\S]*?p_vouchers jsonb,[\s\S]*?p_duration_days integer DEFAULT 180,[\s\S]*?p_max_redemptions integer DEFAULT 1,[\s\S]*?p_expires_at timestamptz DEFAULT NULL[\s\S]*?RETURNS jsonb[\s\S]*?LANGUAGE plpgsql[\s\S]*?SECURITY DEFINER[\s\S]*?SET search_path = ''/
    );
    assert.match(
      migration,
      /CREATE OR REPLACE FUNCTION public\.revoke_school_access_voucher\([\s\S]*?p_voucher_id uuid[\s\S]*?RETURNS jsonb[\s\S]*?LANGUAGE plpgsql[\s\S]*?SECURITY DEFINER[\s\S]*?SET search_path = ''/
    );

    // 2. Role, IND-DIRECT, bundle, batch, duration, max_redemptions, license FOR UPDATE & pillar guards
    for (const token of [
      'auth.uid()',
      'COORDINATOR_ROLE_REQUIRED',
      'DIRECT_POOL_ISSUANCE_FORBIDDEN',
      'IND-DIRECT',
      'INVALID_BUNDLE_ID',
      'SCHOOL_LICENSE_INACTIVE',
      'BUNDLE_EXCEEDS_SCHOOL_PILLARS',
      'VOUCHER_NOT_FOUND',
      'FOR UPDATE',
      'v_granted_pillars <@ v_allowed_pillars',
      'BETWEEN 7 AND 1095',
      'BETWEEN 1 AND 5000',
      'BETWEEN 1 AND 100',
      '^[0-9a-f]{64}$',
      '^SPK-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$',
      'already_revoked',
    ]) {
      assert.ok(
        migration.includes(token),
        `Migration 0017 missing expected guard/token: ${token}`
      );
    }

    // 3. Exact access_vouchers column alignment & zero plaintext persistence
    const insertBlockMatch = migration.match(
      /INSERT INTO public\.access_vouchers\s*\(([\s\S]*?)\)/
    );
    assert.ok(insertBlockMatch, 'Migration 0017 must insert into public.access_vouchers');
    const insertedCols = insertBlockMatch[1]!
      .split(',')
      .map((col) => col.trim())
      .filter(Boolean);
    assert.deepEqual(insertedCols, [
      'code_sha256',
      'code_prefix',
      'school_id',
      'bundle_id',
      'granted_pillars',
      'duration_days',
      'max_redemptions',
      'redemptions_count',
      'expires_at',
      'status',
      'created_by',
    ]);
    assert.doesNotMatch(
      migration,
      /\b(?:plaintext_code|raw_code|voucher_code)\b/i,
      'Migration 0017 must never store or accept plaintext voucher codes'
    );

    // 4. Strict EXECUTE privileges
    assert.match(
      migration,
      /REVOKE ALL ON FUNCTION public\.issue_school_access_vouchers\(text, jsonb, integer, integer, timestamptz\) FROM PUBLIC, anon;/
    );
    assert.match(
      migration,
      /GRANT EXECUTE ON FUNCTION public\.issue_school_access_vouchers\(text, jsonb, integer, integer, timestamptz\) TO authenticated, service_role;/
    );
    assert.match(
      migration,
      /REVOKE ALL ON FUNCTION public\.revoke_school_access_voucher\(uuid\) FROM PUBLIC, anon;/
    );
    assert.match(
      migration,
      /GRANT EXECUTE ON FUNCTION public\.revoke_school_access_voucher\(uuid\) TO authenticated, service_role;/
    );

    // 5. Exact RPC definitions in src/types/database.ts
    const dbTypes = readRepoFile('src/types/database.ts');
    assert.match(
      dbTypes,
      /issue_school_access_vouchers:\s*\{[\s\S]*?p_bundle_id:\s*VoucherBundleIdDb;[\s\S]*?p_vouchers:\s*Json;[\s\S]*?Returns:\s*Json;/
    );
    assert.match(
      dbTypes,
      /revoke_school_access_voucher:\s*\{[\s\S]*?p_voucher_id:\s*string;[\s\S]*?Returns:\s*Json;/
    );
  });

  it('Test 2 — Dev-Preview Coordinator Batch Issuance, Role/IND-DIRECT/Out-of-Scope Rejections, Student IND-DIRECT Redemption Unlock & Revocation -> VOUCHER_REVOKED', async () => {
    resetDevPreviewCommercialStore();
    try {
      const store = getDevPreviewCommercialStore();
      // Add a school licensed strictly for core_fluency + olevel to test pillar-subset guard
      store.schoolNamesByCode['ISB-OLV'] = 'Islamabad O-Level Academy';
      store.licensesBySchoolCode['ISB-OLV'] = {
        id: 'dev-lic-isb-olv',
        schoolId: '00000000-0000-4000-8000-000000000112',
        schoolCode: 'ISB-OLV',
        planTier: 'school_olevel_core',
        status: 'active',
        allowedPillars: ['core_fluency', 'olevel'],
        seatLimit: 120,
        seatsUsed: 48,
        startsAt: '2026-01-01T00:00:00.000Z',
        expiresAt: null,
      };

      // 1. Teacher role cannot issue vouchers
      const teacherRejected = issueVoucherBatchInDevPreviewStore({
        bundleId: 'olevel_board_pass',
        quantity: 2,
        schoolCode: 'LHR-094',
        viewerRole: 'teacher',
      });
      assert.equal(teacherRejected.ok, false);
      if (!teacherRejected.ok) {
        assert.equal(teacherRejected.errorCode, 'COORDINATOR_ROLE_REQUIRED');
      }

      // 2. IND-DIRECT cannot issue institutional batches
      const directRejected = issueVoucherBatchInDevPreviewStore({
        bundleId: 'olevel_board_pass',
        quantity: 2,
        schoolCode: DIRECT_POOL_SCHOOL_CODE,
        viewerRole: 'coordinator',
      });
      assert.equal(directRejected.ok, false);
      if (!directRejected.ok) {
        assert.equal(
          directRejected.errorCode,
          'DIRECT_POOL_ISSUANCE_FORBIDDEN'
        );
      }

      // 3. Out-of-scope bundle rejected when school only licenses core_fluency + olevel
      const outOfScopeRejected = issueVoucherBatchInDevPreviewStore({
        bundleId: 'oet_clinical_pass',
        quantity: 2,
        schoolCode: 'ISB-OLV',
        viewerRole: 'coordinator',
      });
      assert.equal(outOfScopeRejected.ok, false);
      if (!outOfScopeRejected.ok) {
        assert.equal(
          outOfScopeRejected.errorCode,
          'BUNDLE_EXCEEDS_SCHOOL_PILLARS'
        );
      }

      // 4. Batch size out of 1..100 rejected
      const tooLarge = issueVoucherBatchInDevPreviewStore({
        bundleId: 'olevel_board_pass',
        quantity: 101,
        schoolCode: 'LHR-094',
        viewerRole: 'coordinator',
      });
      assert.equal(tooLarge.ok, false);
      if (!tooLarge.ok) {
        assert.equal(tooLarge.errorCode, 'INVALID_BATCH_SIZE');
      }

      // 5. Coordinator issues 3 checksummed O-Level vouchers for ISB-OLV
      const issued = issueVoucherBatchInDevPreviewStore({
        bundleId: 'olevel_board_pass',
        quantity: 3,
        durationDays: 180,
        maxRedemptions: 1,
        schoolCode: 'ISB-OLV',
        viewerRole: 'coordinator',
      });
      assert.equal(issued.ok, true);
      assert.ok(issued.ok);
      assert.equal(issued.issuedCount, 3);
      assert.equal(issued.rows.length, 3);
      for (const row of issued.rows) {
        assert.equal(validateVoucherCodeChecksum(row.code).valid, true);
        assert.equal(row.codePrefix, row.code.slice(0, 8));
      }

      // Confirm loadInstitutionalCommercialSummary shows coordinator ledger vs teacher read-only view
      const coordSummary = await loadInstitutionalCommercialSummary({
        schoolCodeOverride: 'ISB-OLV',
        viewerRoleOverride: 'coordinator',
      });
      assert.ok(coordSummary);
      assert.equal(coordSummary.canManageVouchers, true);
      assert.equal(coordSummary.vouchers.length, 3);
      assert.equal(coordSummary.seatUtilizationPct, 40);

      const teacherSummary = await loadInstitutionalCommercialSummary({
        schoolCodeOverride: 'ISB-OLV',
        viewerRoleOverride: 'teacher',
      });
      assert.ok(teacherSummary);
      assert.equal(teacherSummary.canManageVouchers, false);
      assert.equal(teacherSummary.vouchers.length, 0);

      // 6. Cross-school tenant isolation: IND-DIRECT student cannot redeem ISB-OLV voucher
      const crossSchoolAttempt = redeemVoucherInDevPreviewStore({
        rawCode: issued.rows[0]!.code,
        schoolCode: DIRECT_POOL_SCHOOL_CODE,
        userId: 'stu-ind-1',
      });
      assert.equal(crossSchoolAttempt.ok, false);
      if (!crossSchoolAttempt.ok) {
        assert.equal(crossSchoolAttempt.errorCode, 'SCHOOL_MISMATCH');
      }

      // Same-school student redeems ISB-OLV voucher #1 cleanly
      const sameSchoolRedeem = redeemVoucherInDevPreviewStore({
        rawCode: issued.rows[0]!.code,
        schoolCode: 'ISB-OLV',
        userId: 'stu-isb-1',
      });
      assert.equal(sameSchoolRedeem.ok, true);

      // 7. Student IND-DIRECT redemption unlock round-trip: locked -> redeemed -> full_entitled
      const beforePassport = await loadStudentEntitlementPassport({
        schoolCodeOverride: DIRECT_POOL_SCHOOL_CODE,
        userIdOverride: 'stu-ind-1',
      });
      assert.equal(
        evaluateVerticalContentAccess(beforePassport, {
          pillar: 'olevel',
          kind: 'lesson',
          lessonId: 'ob1-l2',
        }).accessMode,
        'requires_voucher_or_school_upgrade'
      );

      const indRedeem = redeemVoucherInDevPreviewStore({
        rawCode: DEV_PREVIEW_DEMO_VOUCHERS.olevel_board_pass,
        schoolCode: DIRECT_POOL_SCHOOL_CODE,
        userId: 'stu-ind-1',
      });
      assert.equal(indRedeem.ok, true);
      if (indRedeem.ok) {
        assert.equal(
          evaluateVerticalContentAccess(indRedeem.passport, {
            pillar: 'olevel',
            kind: 'lesson',
            lessonId: 'ob1-l2',
          }).accessMode,
          'full_entitled'
        );
      }

      // 8. Coordinator revokes voucher #2 -> student redemption returns VOUCHER_REVOKED
      const targetVoucher = issued.rows[1]!;
      const revoked = revokeVoucherInDevPreviewStore({
        voucherId: targetVoucher.id,
        schoolCode: 'ISB-OLV',
        viewerRole: 'coordinator',
      });
      assert.equal(revoked.ok, true);
      if (revoked.ok) {
        assert.equal(revoked.alreadyRevoked, false);
      }

      const redeemedAfterRevoke = redeemVoucherInDevPreviewStore({
        rawCode: targetVoucher.code,
        schoolCode: 'ISB-OLV',
        userId: 'stu-isb-2',
      });
      assert.equal(redeemedAfterRevoke.ok, false);
      if (!redeemedAfterRevoke.ok) {
        assert.equal(redeemedAfterRevoke.errorCode, 'VOUCHER_REVOKED');
      }
    } finally {
      resetDevPreviewCommercialStore();
    }
  });

  it('Test 3 — Formula-Safe RFC-4180 CSV Export Neutralizing =/+/-/@/Tab/CR Injection & Allowed Bundle Filtering', () => {
    const olevelOnlyBundles = getAllowedVoucherBundlesForPillars([
      'core_fluency',
      'olevel',
    ]);
    assert.deepEqual(
      olevelOnlyBundles.map((b) => b.bundleId),
      ['olevel_board_pass']
    );

    const allBundles = getAllowedVoucherBundlesForPillars([
      'core_fluency',
      'olevel',
      'ielts',
      'oet',
      'career',
    ]);
    assert.equal(allBundles.length, 5);

    const rows: IssuedOneTimeVoucherRow[] = [
      {
        id: 'v-1',
        code: 'SPK-9F4K-2M7X-8P3Q',
        codePrefix: 'SPK-9F4K',
        bundleId: 'olevel_board_pass',
        grantedPillars: ['olevel'],
        durationDays: 180,
        maxRedemptions: 1,
        expiresAt: null,
        createdAt: '2026-06-01T00:00:00.000Z',
      },
      {
        id: 'v-2',
        code: '+SUM(1,2)',
        codePrefix: '-BAD',
        bundleId: 'ielts_band8_pass',
        grantedPillars: ['ielts'],
        durationDays: 180,
        maxRedemptions: 5,
        expiresAt: '@HYPERLINK("https://evil.test","x")',
        createdAt: '2026-06-01T00:00:00.000Z',
      },
    ];

    const csv = buildIssuedVouchersCsv({
      schoolCode: '=CMD("calc")',
      schoolName: 'Beacon, "Lahore" Campus',
      rows,
    });

    const lines = csv.split('\r\n');
    assert.equal(lines.length, 3);
    assert.equal(
      lines[0],
      'School Code,School Name,Voucher Code,Prefix,Exam Pass Bundle,Unlocked Studios,Duration Days,Max Uses,Expires At'
    );
    assert.ok(
      lines[1]!.startsWith('"\'=CMD(""calc"")","Beacon, ""Lahore"" Campus",'),
      `Expected neutralized formula & RFC-4180 quotes in row 1, got: ${lines[1]}`
    );
    assert.ok(
      lines[2]!.includes('"\'+SUM(1,2)",\'-BAD,'),
      `Expected neutralized + and - prefixes in row 2, got: ${lines[2]}`
    );
    assert.ok(
      lines[2]!.includes('"\'@HYPERLINK(""https://evil.test"",""x"")"'),
      `Expected neutralized @ formula prefix in row 2, got: ${lines[2]}`
    );
  });

  it('Test 4 — /teacher Coordinator Console Wiring, Untouched TeacherAnalyticsClient.tsx & teacher/loader.ts, and Zero service_role in Commercial Modules', () => {
    const teacherPageSrc = readRepoFile('src/app/(student)/teacher/page.tsx');
    assert.match(teacherPageSrc, /loadInstitutionalCommercialSummary\(\)/);
    assert.match(
      teacherPageSrc,
      /<CoordinatorLicenseVoucherPanel\s+initialSummary=\{commercialSummary\}\s*\/>/
    );

    const panelSrc = readRepoFile(
      'src/components/features/commercial/CoordinatorLicenseVoucherPanel.tsx'
    );
    assert.match(panelSrc, /issueSchoolVoucherBatchAction/);
    assert.match(panelSrc, /revokeSchoolAccessVoucherAction/);
    assert.match(panelSrc, /buildIssuedVouchersCsv/);
    assert.match(panelSrc, /Download Batch CSV/);
    assert.match(panelSrc, /Copy All Codes/);
    assert.match(panelSrc, /coord-seat-fill-w-/);
    assert.match(panelSrc, /Faculty Read-Only License View/);

    const actionsSrc = readRepoFile('src/lib/commercial/actions.ts');
    assert.match(actionsSrc, /export async function issueSchoolVoucherBatchAction/);
    assert.match(actionsSrc, /export async function revokeSchoolAccessVoucherAction/);
    assert.match(actionsSrc, /rpc\(\s*'issue_school_access_vouchers'/);
    assert.match(actionsSrc, /rpc\(\s*'revoke_school_access_voucher'/);
    assert.match(actionsSrc, /issue-vouchers:/);
    assert.match(actionsSrc, /revalidatePath\('\/teacher'\)/);

    // Verify TeacherAnalyticsClient.tsx and src/lib/teacher/loader.ts remain isolated from commercial voucher/license logic
    const teacherClientSrc = readRepoFile(
      'src/components/features/teacher/TeacherAnalyticsClient.tsx'
    );
    const teacherLoaderSrc = readRepoFile('src/lib/teacher/loader.ts');
    assert.doesNotMatch(
      teacherClientSrc,
      /@\/lib\/commercial|CoordinatorLicenseVoucherPanel|access_vouchers|school_licenses/,
      'TeacherAnalyticsClient.tsx must stay decoupled from commercial voucher/license panels'
    );
    assert.doesNotMatch(
      teacherLoaderSrc,
      /@\/lib\/commercial|access_vouchers|school_licenses|createSupabaseServiceRoleClient|SUPABASE_SERVICE_ROLE_KEY/,
      'src/lib/teacher/loader.ts must stay decoupled from commercial voucher/license queries'
    );

    // Zero service_role anywhere in src/lib/commercial/* or src/components/features/commercial/*
    for (const rel of [
      'src/lib/commercial/voucher-codec.ts',
      'src/lib/commercial/entitlement-kernel.ts',
      'src/lib/commercial/queries.ts',
      'src/lib/commercial/actions.ts',
      'src/lib/commercial/try-demo-engine.ts',
      'src/components/features/commercial/CoordinatorLicenseVoucherPanel.tsx',
      'src/components/features/commercial/VerticalSoftUpgradeGate.tsx',
      'src/components/features/commercial/VoucherRedeemModal.tsx',
      'src/components/features/commercial/StudentPlanPassportCard.tsx',
      'src/components/features/commercial/PublicPricingClient.tsx',
      'src/components/features/commercial/PublicTryStudioClient.tsx',
    ]) {
      const src = readRepoFile(rel);
      assert.doesNotMatch(
        src,
        /service_role|SUPABASE_SERVICE_ROLE_KEY|createSupabaseServiceRoleClient|createSupabaseAdminClient/i,
        `${rel} must never reference service_role or admin clients`
      );
    }
  });

  it('Test 5 — All 12 Vertical Sub-Routes Preserve force-dynamic, notFound() Before Gate, 1-Based dossierIndex & VerticalSoftUpgradeGate 3-Mode Contract', () => {
    const verticalRoutes: Array<{
      path: string;
      pillar: string;
      kind: 'lesson' | 'dossier' | 'simulation_arena';
      sampleLessonHref: string;
      hubHref: string;
    }> = [
      {
        path: 'src/app/(student)/ielts/lessons/[lessonId]/page.tsx',
        pillar: 'ielts',
        kind: 'lesson',
        sampleLessonHref: '/ielts/lessons/ielts-m1-l1',
        hubHref: '/ielts',
      },
      {
        path: 'src/app/(student)/ielts/dossiers/[dossierId]/page.tsx',
        pillar: 'ielts',
        kind: 'dossier',
        sampleLessonHref: '/ielts/lessons/ielts-m1-l1',
        hubHref: '/ielts',
      },
      {
        path: 'src/app/(student)/ielts/simulations/[slotId]/page.tsx',
        pillar: 'ielts',
        kind: 'simulation_arena',
        sampleLessonHref: '/ielts/lessons/ielts-m1-l1',
        hubHref: '/ielts',
      },
      {
        path: 'src/app/(student)/oet/lessons/[lessonId]/page.tsx',
        pillar: 'oet',
        kind: 'lesson',
        sampleLessonHref: '/oet/lessons/o1-l1',
        hubHref: '/oet',
      },
      {
        path: 'src/app/(student)/oet/dossiers/[dossierId]/page.tsx',
        pillar: 'oet',
        kind: 'dossier',
        sampleLessonHref: '/oet/lessons/o1-l1',
        hubHref: '/oet',
      },
      {
        path: 'src/app/(student)/oet/simulations/[slotId]/page.tsx',
        pillar: 'oet',
        kind: 'simulation_arena',
        sampleLessonHref: '/oet/lessons/o1-l1',
        hubHref: '/oet',
      },
      {
        path: 'src/app/(student)/career/lessons/[lessonId]/page.tsx',
        pillar: 'career',
        kind: 'lesson',
        sampleLessonHref: '/career/lessons/c1-l1',
        hubHref: '/career',
      },
      {
        path: 'src/app/(student)/career/dossiers/[dossierId]/page.tsx',
        pillar: 'career',
        kind: 'dossier',
        sampleLessonHref: '/career/lessons/c1-l1',
        hubHref: '/career',
      },
      {
        path: 'src/app/(student)/career/simulations/[slotId]/page.tsx',
        pillar: 'career',
        kind: 'simulation_arena',
        sampleLessonHref: '/career/lessons/c1-l1',
        hubHref: '/career',
      },
      {
        path: 'src/app/(student)/olevel/lessons/[lessonId]/page.tsx',
        pillar: 'olevel',
        kind: 'lesson',
        sampleLessonHref: '/olevel/lessons/ob1-l1',
        hubHref: '/olevel',
      },
      {
        path: 'src/app/(student)/olevel/dossiers/[dossierId]/page.tsx',
        pillar: 'olevel',
        kind: 'dossier',
        sampleLessonHref: '/olevel/lessons/ob1-l1',
        hubHref: '/olevel',
      },
      {
        path: 'src/app/(student)/olevel/simulations/[slotId]/page.tsx',
        pillar: 'olevel',
        kind: 'simulation_arena',
        sampleLessonHref: '/olevel/lessons/ob1-l1',
        hubHref: '/olevel',
      },
    ];

    assert.equal(verticalRoutes.length, 12);

    for (const route of verticalRoutes) {
      const src = readRepoFile(route.path);
      assert.match(
        src,
        /export const dynamic = 'force-dynamic';/,
        `${route.path} must preserve force-dynamic`
      );
      assert.match(
        src,
        /loadStudentEntitlementPassport\(\)/,
        `${route.path} must load student entitlement passport`
      );

      const notFoundPos = src.indexOf('notFound()');
      const gatePos = src.indexOf('<VerticalSoftUpgradeGate');
      assert.ok(
        notFoundPos > 0 && gatePos > notFoundPos,
        `${route.path} must call notFound() strictly before <VerticalSoftUpgradeGate`
      );

      assert.ok(
        src.includes(`pillar: '${route.pillar}'`),
        `${route.path} must pass pillar: '${route.pillar}'`
      );
      assert.ok(
        src.includes(`kind: '${route.kind}'`),
        `${route.path} must pass kind: '${route.kind}'`
      );
      assert.ok(
        src.includes(`hubHref="${route.hubHref}"`),
        `${route.path} must pass hubHref="${route.hubHref}"`
      );
      assert.ok(
        src.includes(`sampleLessonHref="${route.sampleLessonHref}"`),
        `${route.path} must pass sampleLessonHref="${route.sampleLessonHref}"`
      );

      if (route.kind === 'dossier') {
        assert.match(
          src,
          /dossierIndex:\s*idx\s*\+\s*1/,
          `${route.path} must pass 1-based dossierIndex: idx + 1`
        );
      }
    }

    // Verify VerticalSoftUpgradeGate 3-mode contract
    const gateSrc = readRepoFile(
      'src/components/features/commercial/VerticalSoftUpgradeGate.tsx'
    );
    assert.match(
      gateSrc,
      /if\s*\(decision\.allowed\s*&&\s*decision\.accessMode\s*===\s*'full_entitled'\)\s*\{\s*return\s*<>\{children\}<\/>;\s*\}/
    );
    assert.match(gateSrc, /decision\.accessMode\s*===\s*'free_preview_sample'/);
    assert.match(gateSrc, /soft-preview-ribbon/);
    assert.match(
      gateSrc,
      /Free Sample Preview · Full interactive access to this starter unit/
    );
    assert.match(gateSrc, /soft-upgrade-drawer-card/);
    assert.match(gateSrc, /Activate Access Voucher/);
    assert.match(gateSrc, /<VoucherRedeemModal\b/);
    assert.match(gateSrc, /all_access_pass/);
    assert.match(gateSrc, /PKR/);
    assert.match(gateSrc, /USD/);
  });

  it('Test 6 — globals.css Budget, commercial.css Balanced Braces & >= 12px Font Floor, Zero Cobalt/Purple, Zero <h3> & Zero Inline style={{', () => {
    const globalsCss = readRepoFile('src/app/globals.css');
    const globalsLines = globalsCss.split('\n').length;
    assert.ok(
      globalsLines < 14450,
      `globals.css must stay strictly < 14,450 lines (currently ${globalsLines})`
    );
    assert.equal(
      (globalsCss.match(/\{/g) ?? []).length,
      (globalsCss.match(/\}/g) ?? []).length,
      'globals.css must have balanced braces'
    );

    const commercialCss = readRepoFile('src/app/(public)/commercial.css');
    assert.equal(
      (commercialCss.match(/\{/g) ?? []).length,
      (commercialCss.match(/\}/g) ?? []).length,
      'commercial.css must have balanced braces'
    );
    assert.match(commercialCss, /\.coord-seat-fill-w-0\s*\{\s*width:\s*0%;\s*\}/);
    assert.match(
      commercialCss,
      /\.coord-seat-fill-w-100\s*\{\s*width:\s*100%;\s*\}/
    );
    assert.match(
      commercialCss,
      /@media print\s*\{[\s\S]*?\.soft-preview-ribbon[\s\S]*?\.soft-upgrade-drawer-card[\s\S]*?display:\s*none !important;/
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

    const forbiddenColorRe =
      /#(?:1D4ED8|2563EB|3B82F6|60A5FA|7C3AED|8B5CF6|9333EA|6366F1|4F46E5)\b/i;

    const scopedFiles = [
      'src/types/commercial.ts',
      'src/types/database.ts',
      'src/lib/commercial/queries.ts',
      'src/lib/commercial/actions.ts',
      'src/app/(public)/commercial.css',
      'src/app/(student)/teacher/page.tsx',
      'src/app/(student)/ielts/lessons/[lessonId]/page.tsx',
      'src/app/(student)/ielts/dossiers/[dossierId]/page.tsx',
      'src/app/(student)/ielts/simulations/[slotId]/page.tsx',
      'src/app/(student)/oet/lessons/[lessonId]/page.tsx',
      'src/app/(student)/oet/dossiers/[dossierId]/page.tsx',
      'src/app/(student)/oet/simulations/[slotId]/page.tsx',
      'src/app/(student)/career/lessons/[lessonId]/page.tsx',
      'src/app/(student)/career/dossiers/[dossierId]/page.tsx',
      'src/app/(student)/career/simulations/[slotId]/page.tsx',
      'src/app/(student)/olevel/lessons/[lessonId]/page.tsx',
      'src/app/(student)/olevel/dossiers/[dossierId]/page.tsx',
      'src/app/(student)/olevel/simulations/[slotId]/page.tsx',
      'supabase/migrations/0017_coordinator_voucher_issuance_rpcs.sql',
      'src/components/features/commercial/CoordinatorLicenseVoucherPanel.tsx',
      'src/components/features/commercial/VerticalSoftUpgradeGate.tsx',
    ];

    for (const rel of scopedFiles) {
      const src = readRepoFile(rel);
      assert.doesNotMatch(
        src,
        forbiddenColorRe,
        `Forbidden Cobalt/purple hex token found in ${rel}`
      );
      assert.doesNotMatch(src, /<h3[\s>]/i, `Forbidden <h3> tag in ${rel}`);
      assert.doesNotMatch(
        src,
        /style=\{\{/,
        `Forbidden inline style={{...}} found in ${rel}`
      );
    }
  });
});
