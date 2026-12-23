import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  CAREER_AUTHORED_LESSONS_BY_ID,
  CAREER_MODULE_CATALOG,
  CAREER_SPIRAL_BRIDGE_LOOKUP,
} from '../src/lib/career/blueprint.ts';
import {
  evaluateCareerTechnicalTradeoff,
  evaluateCareerWorkplaceAuthority,
} from '../src/lib/career/tradeoff-workplace-evaluator.ts';
import type {
  CareerEmployerBarId,
  CareerTechnicalTradeoffTrackPacket,
  CareerTrackId,
  CareerWorkplaceTrackPacket,
} from '../src/types/career.ts';

const REPO_ROOT = process.cwd();

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(REPO_ROOT, relPath), 'utf8');
}

function countBraces(css: string): { open: number; close: number } {
  const open = (css.match(/\{/g) ?? []).length;
  const close = (css.match(/\}/g) ?? []).length;
  return { open, close };
}

const ALL_TRACKS: readonly CareerTrackId[] = [
  'software_engineering',
  'business_consulting',
  'healthcare_nhs',
  'global_remote_ops',
  'grad_fellowships',
];

const TRACK_DEFAULT_BAR: Record<CareerTrackId, CareerEmployerBarId> = {
  software_engineering: 'big_tech_bar_raiser',
  business_consulting: 'mckinsey_pei_consulting',
  healthcare_nhs: 'uk_nhs_values_panel',
  global_remote_ops: 'global_remote_async_avi',
  grad_fellowships: 'scholarship_fellowship_panel',
};

describe('Wave CAR-4 — C5 Technical/Case Trade-Off Verbalizer, C6 Workplace Authority & 40/40 Complete C1–C6 Skill Lessons', () => {
  it('Test 1 — Post-Wave-CAR-6 Graduation Guardrails, Balanced CSS Braces, >=12px Floor, Hygiene & Server-Only Groq Boundary', () => {
    // Clutter-free entry surfaces stay free of /career banners
    const clutterFreeEntrySurfaces = [
      'src/components/features/today/TodayStudioClient.tsx',
      'src/components/features/learning-path/LearningPathClient.tsx',
      'src/app/(auth)/login/page.tsx',
    ];
    for (const rel of clutterFreeEntrySurfaces) {
      assert.doesNotMatch(
        readRepoFile(rel),
        /\/career\b|Career\s*&\s*Interviews/i,
        `Entry clutter violation: ${rel} must not expose /career banners`
      );
    }

    // Unbuilt Verticals #3 & #4 stay 100% stealth across all 6 global nav/entry surfaces
    const stealthSurfaces = [
      'src/components/layout/Topbar.tsx',
      'src/components/layout/Sidebar.tsx',
      'src/components/layout/MobileBottomNav.tsx',
      ...clutterFreeEntrySurfaces,
    ];
    for (const rel of stealthSurfaces) {
      const content = readRepoFile(rel);
      assert.doesNotMatch(
        content,
        /\/pte\b|\/duolingo\b|\/olevel\b|\/board-prep\b|Coming\s+Soon/i,
        `Stealth violation: ${rel} must not expose unbuilt verticals`
      );
    }

    const topbar = readRepoFile('src/components/layout/Topbar.tsx');
    const examsMatch = topbar.match(
      /export const EXAMS_DROPDOWN_ITEMS:\s*DomainDropdownItem\[\]\s*=\s*\[([\s\S]*?)\];/
    );
    assert.ok(examsMatch, 'Topbar.tsx must export EXAMS_DROPDOWN_ITEMS');
    const itemHrefs = [...examsMatch[1]!.matchAll(/href:\s*'([^']+)'/g)].map(
      (m) => m[1]
    );
    assert.deepEqual(itemHrefs, ['/ielts', '/oet', '/career']);

    assert.doesNotMatch(
      readRepoFile('src/app/globals.css'),
      /\.career-/,
      'globals.css must stay free of .career-* route styles'
    );

    // Balanced braces across all 4 CSS files
    for (const cssPath of [
      'src/app/globals.css',
      'src/app/(student)/ielts/ielts.css',
      'src/app/(student)/oet/oet.css',
      'src/app/(student)/career/career.css',
    ]) {
      const { open, close } = countBraces(readRepoFile(cssPath));
      assert.equal(open, close, `${cssPath} brace mismatch (${open}/${close})`);
    }

    // >= 12px font floor in career.css
    const careerCss = readRepoFile('src/app/(student)/career/career.css');
    const fontMatches = Array.from(
      careerCss.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/gi)
    );
    assert.ok(fontMatches.length > 0);
    for (const m of fontMatches) {
      assert.ok(
        Number(m[1]) >= 12,
        `career.css contains sub-12px font-size: ${m[0]}`
      );
    }

    // Zero Cobalt/purple, zero <h3>, zero "Prompt" jargon, zero client groq-grader imports
    const forbiddenColorRe =
      /#(?:4F46E5|6366F1|8B5CF6|3B82F6|2563EB|7C3AED)/i;
    assert.doesNotMatch(careerCss, forbiddenColorRe);

    const clientFiles = [
      'src/components/features/career/CareerTechnicalTradeoffStudio.tsx',
      'src/components/features/career/CareerWorkplaceAuthorityStudio.tsx',
      'src/components/features/career/CareerLessonWorkspaceClient.tsx',
    ];
    for (const cf of clientFiles) {
      const src = readRepoFile(cf);
      assert.doesNotMatch(src, forbiddenColorRe, `${cf} forbidden brand color`);
      assert.doesNotMatch(src, /<h3[\s>]/i, `${cf} must not skip to <h3>`);
      assert.doesNotMatch(
        src,
        /\bPrompt\b/,
        `${cf} must not expose Prompt jargon`
      );
      assert.doesNotMatch(
        src,
        /workplace-groq-grader|panel-groq-grader|career-groq-grader/,
        `${cf} must never import server-only groq graders`
      );
    }

    // Server-only Groq grader guard & zero service_role
    const graderSrc = readRepoFile('src/lib/career/workplace-groq-grader.ts');
    assert.match(graderSrc, /typeof window !== 'undefined'/);
    for (const sf of [
      'src/lib/career/tradeoff-workplace-evaluator.ts',
      'src/lib/career/workplace-groq-grader.ts',
      'src/lib/career/corpus-tradeoff-workplace.ts',
      'src/lib/career/actions.ts',
    ]) {
      assert.doesNotMatch(
        readRepoFile(sf),
        /service_role|SUPABASE_SERVICE_ROLE_KEY|createSupabaseAdminClient/i,
        `${sf} must remain strictly RLS-only`
      );
    }
  });

  it('Test 2 — 100% Completion of All 40 / 40 C1–C6 Skill Lessons & All 70 C5/C6 Model Solutions Clear >= 4.10 BARS', () => {
    assert.equal(Object.keys(CAREER_AUTHORED_LESSONS_BY_ID).length, 40);

    // Zero 'upcoming' lessons remaining across C1–C6
    const skillModules = CAREER_MODULE_CATALOG.filter((m) =>
      ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'].includes(m.id)
    );
    assert.equal(skillModules.length, 6);
    let totalSkillLessons = 0;
    for (const mod of skillModules) {
      for (const lesson of mod.lessons ?? []) {
        totalSkillLessons += 1;
        assert.equal(
          lesson.contentStatus,
          'authored',
          `Lesson ${lesson.id} must have contentStatus === 'authored'`
        );
        assert.ok(
          CAREER_AUTHORED_LESSONS_BY_ID[lesson.id],
          `Lesson ${lesson.id} missing from CAREER_AUTHORED_LESSONS_BY_ID`
        );
      }
    }
    assert.equal(totalSkillLessons, 40);

    // Audit all 6 C5 lessons (30 track packets)
    const c5Ids = ['c5-l1', 'c5-l2', 'c5-l3', 'c5-l4', 'c5-l5', 'c5-l6'];
    let c5PacketCount = 0;
    for (const id of c5Ids) {
      const entry = CAREER_AUTHORED_LESSONS_BY_ID[id]!;
      assert.match(entry.content.hiringBriefing.urduBriefingGloss, /[\u0600-\u06FF]/);
      assert.match(entry.content.pragmaticContrast.urduContrastiveNote, /[\u0600-\u06FF]/);
      assert.equal(entry.content.signalTriage.items.length, 4);
      assert.equal(entry.content.genomeRecall.items.length, 3);
      for (const b of entry.content.hiringBriefing.coreSpiralBridges) {
        assert.ok(CAREER_SPIRAL_BRIDGE_LOOKUP[b.coreLessonId]);
      }

      const studio = entry.content.committeeStudio;
      assert.equal(studio.kind, 'technical_tradeoff_studio');
      if (studio.kind !== 'technical_tradeoff_studio') continue;

      for (const track of ALL_TRACKS) {
        const packet: CareerTechnicalTradeoffTrackPacket = studio.tracks[track];
        assert.ok(packet);
        assert.equal(packet.clarifyingOptions.length, 4);
        const highLevIds = packet.clarifyingOptions
          .filter((o) => o.isHighLeverage)
          .map((o) => o.id);
        assert.ok(highLevIds.length >= 2 && highLevIds.length <= 3);
        c5PacketCount += 1;

        const estSec = Math.round(
          (packet.modelThinkingAloudTranscript.split(/\s+/).length / 138) * 60
        );
        const evalRes = evaluateCareerTechnicalTradeoff({
          packet,
          employerBar: TRACK_DEFAULT_BAR[track],
          selectedClarifierIds: highLevIds.slice(0, 3),
          transcript: packet.modelThinkingAloudTranscript,
          durationSec: estSec,
          passBarsScore: studio.passBarsScore,
        });

        assert.equal(
          evalRes.passed,
          true,
          `C5 model ${id}:${track} must pass (bars=${evalRes.overallBars}, alerts=${evalRes.ceilingAlerts.join('; ')})`
        );
        assert.ok(
          evalRes.overallBars >= 4.1,
          `C5 model ${id}:${track} expected >= 4.10 BARS, got ${evalRes.overallBars}`
        );
        assert.equal(evalRes.namedExplicitTradeoff, true);
        assert.equal(evalRes.addressedFailureOrFlipTrigger, true);
        assert.equal(evalRes.scopeClarifierScore.jumpedWithoutClarifying, false);
      }
    }
    assert.equal(c5PacketCount, 30);

    // Audit all 8 C6 lessons (40 track packets)
    const c6Ids = [
      'c6-l1',
      'c6-l2',
      'c6-l3',
      'c6-l4',
      'c6-l5',
      'c6-l6',
      'c6-l7',
      'c6-l8',
    ];
    let c6PacketCount = 0;
    for (const id of c6Ids) {
      const entry = CAREER_AUTHORED_LESSONS_BY_ID[id]!;
      assert.match(entry.content.hiringBriefing.urduBriefingGloss, /[\u0600-\u06FF]/);
      assert.match(entry.content.pragmaticContrast.urduContrastiveNote, /[\u0600-\u06FF]/);
      assert.equal(entry.content.signalTriage.items.length, 4);
      assert.equal(entry.content.genomeRecall.items.length, 3);
      for (const b of entry.content.hiringBriefing.coreSpiralBridges) {
        assert.ok(CAREER_SPIRAL_BRIDGE_LOOKUP[b.coreLessonId]);
      }

      const studio = entry.content.committeeStudio;
      assert.equal(studio.kind, 'workplace_authority_studio');
      if (studio.kind !== 'workplace_authority_studio') continue;

      for (const track of ALL_TRACKS) {
        const packet: CareerWorkplaceTrackPacket = studio.tracks[track];
        assert.ok(packet);
        c6PacketCount += 1;

        const t1Sec = Math.round(
          (packet.modelExecutiveResponseTurn1.split(/\s+/).length / 138) * 60
        );
        const t2Sec = Math.round(
          (packet.modelExecutiveResponseTurn2.split(/\s+/).length / 138) * 60
        );

        const evalRes = evaluateCareerWorkplaceAuthority({
          packet,
          employerBar: TRACK_DEFAULT_BAR[track],
          turn1Transcript: packet.modelExecutiveResponseTurn1,
          turn2Transcript: packet.modelExecutiveResponseTurn2,
          turn1DurationSec: t1Sec,
          turn2DurationSec: t2Sec,
          passBarsScore: studio.passBarsScore,
        });

        assert.equal(
          evalRes.passed,
          true,
          `C6 model ${id}:${track} must pass (bars=${evalRes.overallBars}, bluf=${evalRes.landedBlufOrAnchorOpening}, hold=${evalRes.heldBoundaryUnderPushback}, alerts=${evalRes.ceilingAlerts.join('; ')})`
        );
        assert.ok(
          evalRes.overallBars >= 4.1,
          `C6 model ${id}:${track} expected >= 4.10 BARS, got ${evalRes.overallBars}`
        );
        assert.equal(evalRes.landedBlufOrAnchorOpening, true);
        assert.equal(evalRes.heldBoundaryUnderPushback, true);
        assert.equal(evalRes.overranStandupTimebox, false);
      }
    }
    assert.equal(c6PacketCount, 40);
  });

  it('Test 3 — C5 Scope-Clarifier Gate Penalty, Buzzword Detection & Trade-Off Rigor Invariants', () => {
    const studio = CAREER_AUTHORED_LESSONS_BY_ID['c5-l1']!.content.committeeStudio;
    assert.equal(studio.kind, 'technical_tradeoff_studio');
    if (studio.kind !== 'technical_tradeoff_studio') return;
    const packet = studio.tracks.software_engineering;

    // 1. Skipping Phase 1 clarifiers trips premature solution-jump cap <= 3.35 + EG-CAR-09
    const jumpedRes = evaluateCareerTechnicalTradeoff({
      packet,
      employerBar: 'big_tech_bar_raiser',
      selectedClarifierIds: [],
      transcript: packet.modelThinkingAloudTranscript,
      durationSec: 52,
    });
    assert.equal(jumpedRes.scopeClarifierScore.jumpedWithoutClarifying, true);
    assert.equal(jumpedRes.passed, false);
    assert.ok(jumpedRes.overallBars <= 3.35);
    assert.ok(
      jumpedRes.triggeredErrorGenomeIds.includes(
        'eg_car_09_unchunked_monotone_monologue'
      )
    );

    // 2. Buzzword dump without explicit Option A vs B trade-off triggers buzzword flag & EG-CAR-05
    const highLevIds = packet.clarifyingOptions
      .filter((o) => o.isHighLeverage)
      .map((o) => o.id);
    const buzzRes = evaluateCareerTechnicalTradeoff({
      packet,
      employerBar: 'big_tech_bar_raiser',
      selectedClarifierIds: highLevIds,
      transcript:
        'I will deploy kubernetes microservices with blockchain messaging immediately so everything becomes modern, fast, scalable, and handles every customer automatically without any problem at all.',
      durationSec: 25,
    });
    assert.equal(buzzRes.namedExplicitTradeoff, false);
    assert.ok(buzzRes.ungroundedBuzzwords.length >= 2);
    assert.equal(buzzRes.passed, false);
    assert.ok(buzzRes.dimensionScores.tradeoff_rigor <= 2.9);
    assert.ok(
      buzzRes.triggeredErrorGenomeIds.includes(
        'eg_car_05_rehearsed_script_probe_collapse'
      )
    );
  });

  it('Test 4 — C6 75s BLUF Standup Timebox/Diary Penalty & Salary Offer Anti-Folding Invariants', () => {
    // 1. 105-second chronological yesterday-diary standup fails BLUF & timebox -> EG-CAR-12
    const c6L1 = CAREER_AUTHORED_LESSONS_BY_ID['c6-l1']!.content.committeeStudio;
    assert.equal(c6L1.kind, 'workplace_authority_studio');
    if (c6L1.kind !== 'workplace_authority_studio') return;
    const standupPacket = c6L1.tracks.software_engineering;

    const badStandup = evaluateCareerWorkplaceAuthority({
      packet: standupPacket,
      employerBar: 'big_tech_bar_raiser',
      turn1Transcript:
        'Yesterday morning I opened Jira and spent four hours reading old webhook logs and checking Slack messages from last week. Then I talked to a teammate and maybe later we might look into keys.',
      turn1DurationSec: 105,
    });
    assert.equal(badStandup.landedBlufOrAnchorOpening, false);
    assert.equal(badStandup.overranStandupTimebox, true);
    assert.equal(badStandup.passed, false);
    assert.ok(
      badStandup.triggeredErrorGenomeIds.includes(
        'eg_car_12_non_bluf_standup_escalation'
      )
    );

    // 2. Apologetic folding salary response fails -> EG-CAR-06 + EG-CAR-07
    const c6L7 = CAREER_AUTHORED_LESSONS_BY_ID['c6-l7']!.content.committeeStudio;
    assert.equal(c6L7.kind, 'workplace_authority_studio');
    if (c6L7.kind !== 'workplace_authority_studio') return;
    const salaryPacket = c6L7.tracks.software_engineering;

    const foldingSalary = evaluateCareerWorkplaceAuthority({
      packet: salaryPacket,
      employerBar: 'big_tech_bar_raiser',
      turn1Transcript:
        'Respected Sir, sorry for asking about compensation, I understand budget is tight so whatever you think is fair I accept immediately.',
      turn2Transcript:
        'No problem at all, any amount is fine, please forgive me for mentioning it.',
      turn1DurationSec: 16,
      turn2DurationSec: 10,
    });
    assert.equal(foldingSalary.heldBoundaryUnderPushback, false);
    assert.equal(foldingSalary.passed, false);
    assert.ok(foldingSalary.dimensionScores.executive_pragmatics <= 2.7);
    assert.ok(
      foldingSalary.triggeredErrorGenomeIds.includes(
        'eg_car_07_indirect_pushback_offer_folding'
      )
    );
    assert.ok(
      foldingSalary.triggeredErrorGenomeIds.includes(
        'eg_car_06_honorific_apology_overdeference'
      )
    );

    // 3. Collaborative data-anchored counter-offer passes >= 4.10 BARS
    const strongSalary = evaluateCareerWorkplaceAuthority({
      packet: salaryPacket,
      employerBar: 'big_tech_bar_raiser',
      turn1Transcript: salaryPacket.modelExecutiveResponseTurn1,
      turn2Transcript: salaryPacket.modelExecutiveResponseTurn2,
      turn1DurationSec: 32,
      turn2DurationSec: 30,
    });
    assert.equal(strongSalary.passed, true);
    assert.equal(strongSalary.heldBoundaryUnderPushback, true);
    assert.ok(strongSalary.overallBars >= 4.1);
  });
});
