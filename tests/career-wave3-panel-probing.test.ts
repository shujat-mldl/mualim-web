import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  CAREER_AUTHORED_LESSONS_BY_ID,
  CAREER_SPIRAL_BRIDGE_LOOKUP,
} from '../src/lib/career/blueprint.ts';
import {
  advanceCareerInterviewerState,
  buildDeterministicInterviewerFollowUp,
  createInitialCareerProbingState,
  evaluateCareerPanelProbingLoop,
} from '../src/lib/career/interviewer-probing-engine.ts';
import type {
  CareerEmployerBarId,
  CareerPanelTrackCard,
  CareerTrackId,
} from '../src/types/career.ts';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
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

describe('Wave CAR-3 — 3-Layer Slot-Gated Skeptical Probing, NHS Dual-Branch Router, API Route & 40 Authored C4 Panel Loops', () => {
  it('Test 1 — Post-Wave-CAR-6 Graduation Guardrails, CSS Braces, >=12px Floor, API Auth/Rate-Limit & Server-Only Groq Boundary', () => {
    const clutterFreeEntrySurfaces = [
      'src/components/features/today/TodayStudioClient.tsx',
      'src/components/features/learning-path/LearningPathClient.tsx',
      'src/app/(auth)/login/page.tsx',
    ];
    for (const relPath of clutterFreeEntrySurfaces) {
      assert.doesNotMatch(
        readRepoFile(relPath),
        /\/career\b|Career\s*&\s*Interviews/i,
        `Entry clutter leak found in ${relPath}`
      );
    }

    const publicSurfaces = [
      'src/components/layout/Topbar.tsx',
      'src/components/layout/Sidebar.tsx',
      'src/components/layout/MobileBottomNav.tsx',
      ...clutterFreeEntrySurfaces,
    ];
    for (const relPath of publicSurfaces) {
      assert.doesNotMatch(
        readRepoFile(relPath),
        /\/pte\b|\/duolingo\b|\/olevel\b|\/board-prep\b|Coming\s+Soon/i,
        `Unbuilt vertical leaked into ${relPath}`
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

    for (const cssPath of [
      'src/app/globals.css',
      'src/app/(student)/ielts/ielts.css',
      'src/app/(student)/oet/oet.css',
      'src/app/(student)/career/career.css',
    ]) {
      const css = readRepoFile(cssPath);
      const open = (css.match(/\{/g) ?? []).length;
      const close = (css.match(/\}/g) ?? []).length;
      assert.equal(open, close, `Unbalanced braces in ${cssPath}`);
    }
    assert.doesNotMatch(readRepoFile('src/app/globals.css'), /\.career-/);

    const careerCss = readRepoFile('src/app/(student)/career/career.css');
    for (const m of careerCss.matchAll(/font-size:\s*([0-9.]+)(px|rem)/g)) {
      const v = Number.parseFloat(m[1]!);
      const px = m[2] === 'rem' ? v * 16 : v;
      assert.ok(px >= 12, `Sub-12px font in career.css: ${m[0]}`);
    }

    const forbiddenColorRe =
      /#1D4ED8|#2563EB|#3B82F6|--cobalt-|\bcobalt\b|#7C3AED|#8B5CF6|#9333EA/i;
    const panelStudioSrc = readRepoFile(
      'src/components/features/career/CareerLivePanelProbingStudio.tsx'
    );
    assert.doesNotMatch(panelStudioSrc, forbiddenColorRe);
    assert.doesNotMatch(careerCss, forbiddenColorRe);
    assert.doesNotMatch(panelStudioSrc, /<h3\b/);
    assert.doesNotMatch(panelStudioSrc, new RegExp(`\\b${'Pro' + 'mpt'}\\b`));
    assert.doesNotMatch(panelStudioSrc, /panel-groq-grader|career-groq-grader/);
    assert.match(panelStudioSrc, /viewBox="0 0 640 220"/);

    // API route authentication + rate limiting
    const routeSrc = readRepoFile(
      'src/app/api/career/interviewer-turn/route.ts'
    );
    assert.match(routeSrc, /authenticateSpeakingApi\(/);
    assert.match(routeSrc, /checkDistributedRateLimit\(/);
    assert.doesNotMatch(routeSrc, /service_role|SUPABASE_SERVICE_ROLE_KEY/i);

    for (const serverFile of [
      'src/lib/career/interviewer-probing-engine.ts',
      'src/lib/career/panel-groq-grader.ts',
      'src/lib/career/corpus-panel-probing.ts',
      'src/lib/career/actions.ts',
    ]) {
      assert.doesNotMatch(
        readRepoFile(serverFile),
        /service_role|SUPABASE_SERVICE_ROLE_KEY|createSupabaseAdminClient/i,
        `${serverFile} must remain strictly RLS-only`
      );
    }
  });

  it('Test 2 — All 26+ Authored C1–C4 Lessons & All 40 C4 5-Track Panel Loops Clear Strong-Hire Bar (>= 4.10 BARS, >= 3 Slots)', () => {
    assert.ok(Object.keys(CAREER_AUTHORED_LESSONS_BY_ID).length >= 26);

    const c4Ids = [
      'c4-l1',
      'c4-l2',
      'c4-l3',
      'c4-l4',
      'c4-l5',
      'c4-l6',
      'c4-l7',
      'c4-l8',
    ];

    let panelCardCount = 0;
    for (const id of c4Ids) {
      const entry = CAREER_AUTHORED_LESSONS_BY_ID[id];
      assert.ok(entry, `${id} must be authored`);
      assert.equal(entry.slot.contentStatus, 'authored');
      assert.match(entry.content.hiringBriefing.urduBriefingGloss, /[\u0600-\u06FF]/);
      assert.match(entry.content.pragmaticContrast.urduContrastiveNote, /[\u0600-\u06FF]/);
      assert.equal(entry.content.signalTriage.items.length, 4);
      assert.equal(entry.content.genomeRecall.items.length, 3);
      for (const b of entry.content.hiringBriefing.coreSpiralBridges) {
        assert.ok(CAREER_SPIRAL_BRIDGE_LOOKUP[b.coreLessonId]);
      }

      const studio = entry.content.committeeStudio;
      assert.equal(studio.kind, 'live_panel_probing_studio');
      if (studio.kind !== 'live_panel_probing_studio') continue;

      for (const track of ALL_TRACKS) {
        const card: CareerPanelTrackCard = studio.tracks[track];
        assert.ok(card, `${id} missing track ${track}`);
        assert.equal(card.evidenceSlots.length, 4);
        assert.equal(card.exchanges.length, 3);
        panelCardCount += 1;

        const turns = card.exchanges.map((ex, idx) => ({
          turnIndex: idx + 1,
          transcript: ex.modelStrongHireReply,
          durationSec: Math.round(
            (ex.modelStrongHireReply.split(/\s+/).length / 138) * 60
          ),
          inputMode: 'voice' as const,
        }));

        const evalRes = evaluateCareerPanelProbingLoop({
          card,
          employerBar: TRACK_DEFAULT_BAR[track],
          turns,
          passBarsScore: studio.passBarsScore,
        });

        assert.equal(
          evalRes.passed,
          true,
          `C4 panel model ${id}:${track} must pass (bars=${evalRes.overallBars}, slots=${evalRes.satisfiedSlotIds.length}/4, alerts=${evalRes.ceilingAlerts.join('; ')})`
        );
        assert.ok(
          evalRes.overallBars >= 4.1,
          `C4 panel model ${id}:${track} expected >= 4.10 BARS, got ${evalRes.overallBars}`
        );
        assert.ok(
          evalRes.satisfiedSlotIds.length >= 3,
          `C4 panel model ${id}:${track} expected >= 3 slots, got ${evalRes.satisfiedSlotIds.length}`
        );
        assert.equal(evalRes.terminatedBySkepticism, false);
        assert.equal(evalRes.nhsBranchViolationDetected, false);
      }
    }

    assert.equal(panelCardCount, 40);
  });

  it('Test 3 — 3-Layer Evidence-Slot Saturation, "We"-Interrupt Priority, Early-Saturation Exit & 3-Strike Skeptical Wrap-Up', () => {
    const l1Studio = CAREER_AUTHORED_LESSONS_BY_ID['c4-l1']!.content.committeeStudio;
    assert.equal(l1Studio.kind, 'live_panel_probing_studio');
    if (l1Studio.kind !== 'live_panel_probing_studio') return;
    const card = l1Studio.tracks.software_engineering;

    // 1. Three consecutive "we"-masked evasive turns trigger ownership probing & 3-Strike Wrap-Up
    let badState = createInitialCareerProbingState(card);
    const badTurns = [
      'Respected Sir, we looked at the checkout latency together and we talked about options during our team standup.',
      'Honestly we all worked really hard and mistakes were made earlier, so we restarted servers together.',
      'We felt things became smoother and everyone on our squad was happy with our teamwork.',
    ];

    let lastTargetSlot = null;
    for (let i = 0; i < badTurns.length; i += 1) {
      const step = advanceCareerInterviewerState({
        card,
        prevState: badState,
        candidateTranscript: badTurns[i]!,
        durationSec: 20,
      });
      badState = step.nextState;
      lastTargetSlot = step.targetSlot;
      if (i === 0) {
        assert.equal(
          step.targetSlot?.slotId,
          'personal_i_ownership',
          'Collective "we"-masking on Turn 1 must immediately prioritize personal_i_ownership probe'
        );
      }
    }

    assert.equal(badState.terminatedBySkepticism, true);
    assert.ok(badState.credibility < 0.35);

    const wrapUp = buildDeterministicInterviewerFollowUp({
      card,
      nextState: badState,
      lastCandidateTranscript: badTurns[2]!,
      targetSlot: lastTargetSlot,
    });
    assert.equal(wrapUp.shouldWrapUp, true);

    const badLoopEval = evaluateCareerPanelProbingLoop({
      card,
      employerBar: 'big_tech_bar_raiser',
      turns: badTurns.map((t, i) => ({
        turnIndex: i + 1,
        transcript: t,
        durationSec: 20,
      })),
    });
    assert.equal(badLoopEval.passed, false);
    assert.equal(badLoopEval.terminatedBySkepticism, true);
    assert.ok(badLoopEval.overallBars <= 2.7);

    // 2. Strong 3-turn model satisfies 4/4 slots with >= 0.72 credibility -> Early Saturation Exit
    const strongEval = evaluateCareerPanelProbingLoop({
      card,
      employerBar: 'big_tech_bar_raiser',
      turns: card.exchanges.map((ex, idx) => ({
        turnIndex: idx + 1,
        transcript: ex.modelStrongHireReply,
        durationSec: 32,
      })),
    });
    assert.equal(strongEval.satisfiedSlotIds.length, 4);
    assert.ok(strongEval.finalCredibility >= 0.72);
    assert.equal(strongEval.earlySaturated, true);
    assert.equal(strongEval.passed, true);
  });

  it('Test 4 — UK NHS Dual-Branch Router (c4-l6 Acute ABCDE+SBAR vs. c4-l5 Dated STARR Competency)', () => {
    // 1. c4-l6 healthcare_nhs expects Acute ABCDE + SBAR escalation
    const l6Studio = CAREER_AUTHORED_LESSONS_BY_ID['c4-l6']!.content.committeeStudio;
    assert.equal(l6Studio.kind, 'live_panel_probing_studio');
    if (l6Studio.kind !== 'live_panel_probing_studio') return;
    const acuteCard = l6Studio.tracks.healthcare_nhs;
    assert.equal(acuteCard.nhsExpectedBranch, 'abcde_sbar_acute_escalation');

    // Slow past story missing ABCDE/SBAR violates Acute branch & caps NHS <= 1.5/3.0
    const wrongBranchEval = evaluateCareerPanelProbingLoop({
      card: acuteCard,
      employerBar: 'uk_nhs_values_panel',
      turns: [
        {
          turnIndex: 1,
          transcript:
            'Last year during my community clinic placement, I spoke politely with an angry family member about scheduling delays and made sure everyone felt listened to nicely.',
          durationSec: 25,
        },
        {
          turnIndex: 2,
          transcript:
            'I believe empathy and patience solve most hospital challenges when teams communicate calmly.',
          durationSec: 20,
        },
      ],
    });
    assert.equal(wrongBranchEval.nhsBranchViolationDetected, true);
    assert.equal(wrongBranchEval.passed, false);
    assert.ok(
      wrongBranchEval.nhsEquivalentOutOf3 !== null &&
        wrongBranchEval.nhsEquivalentOutOf3 <= 1.5,
      `Expected NHS score <= 1.5/3.0 on Acute branch violation, got ${wrongBranchEval.nhsEquivalentOutOf3}`
    );

    // Proper ABCDE + SBAR escalation passes at >= 2.5/3.0
    const rightAcuteEval = evaluateCareerPanelProbingLoop({
      card: acuteCard,
      employerBar: 'uk_nhs_values_panel',
      turns: acuteCard.exchanges.map((ex, idx) => ({
        turnIndex: idx + 1,
        transcript: ex.modelStrongHireReply,
        durationSec: 36,
      })),
    });
    assert.equal(rightAcuteEval.nhsBranchViolationDetected, false);
    assert.equal(rightAcuteEval.passed, true);
    assert.ok(
      rightAcuteEval.nhsEquivalentOutOf3 !== null &&
        rightAcuteEval.nhsEquivalentOutOf3 >= 2.5
    );

    // 2. c4-l5 healthcare_nhs expects Dated STARR Past Competency
    const l5Studio = CAREER_AUTHORED_LESSONS_BY_ID['c4-l5']!.content.committeeStudio;
    assert.equal(l5Studio.kind, 'live_panel_probing_studio');
    if (l5Studio.kind !== 'live_panel_probing_studio') return;
    const starrCard = l5Studio.tracks.healthcare_nhs;
    assert.equal(starrCard.nhsExpectedBranch, 'starr_past_competency');

    const hypoFailEval = evaluateCareerPanelProbingLoop({
      card: starrCard,
      employerBar: 'uk_nhs_values_panel',
      turns: [
        {
          turnIndex: 1,
          transcript:
            'Usually I would always double-check medications carefully and normally I would inform the senior sister politely because NHS values prioritize patient safety.',
          durationSec: 22,
        },
      ],
    });
    assert.equal(hypoFailEval.nhsBranchViolationDetected, true);
    assert.equal(hypoFailEval.passed, false);

    const starrPassEval = evaluateCareerPanelProbingLoop({
      card: starrCard,
      employerBar: 'uk_nhs_values_panel',
      turns: starrCard.exchanges.map((ex, idx) => ({
        turnIndex: idx + 1,
        transcript: ex.modelStrongHireReply,
        durationSec: 34,
      })),
    });
    assert.equal(starrPassEval.nhsBranchViolationDetected, false);
    assert.equal(starrPassEval.passed, true);
    assert.ok(
      starrPassEval.nhsEquivalentOutOf3 !== null &&
        starrPassEval.nhsEquivalentOutOf3 >= 2.5
    );
  });
});
