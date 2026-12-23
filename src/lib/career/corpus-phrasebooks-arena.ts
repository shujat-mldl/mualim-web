import type {
  CareerArenaSimulationLoopSet,
  CareerAuthoredLessonEntry,
  CareerColdCameraQuestionPacket,
  CareerDiagnosticBaselineDrill,
  CareerExecutivePhrasePair,
  CareerFullHiringLoopFormBank,
  CareerFullHiringLoopTrackPack,
  CareerPanelTrackCard,
  CareerPhrasebookDossierSlot,
  CareerTechnicalTradeoffTrackPacket,
  CareerTrackId,
  CareerWorkplaceTrackPacket,
} from '../../types/career.ts';

/**
 * Wave CAR-5 Authored Corpus for Modules C7 & C8:
 * - C7: 12 Executive Role Phrasebook Dossiers x 12 Audio Pairs = 144 complete pairs
 *       (balanced 6 female / 6 male voices per dossier), tactical rules & 3-option quizzes
 * - C8-M1: 12 Canonical EG-CAR-01..12 Spaced Recall Diagnostic Baseline Drills
 * - C8-M2..C8-M6: 5 Live Multi-Round Arena Sets across all 5 career tracks, including
 *       Zero-Overlap Form A (c8-m2) & Form B (c8-m3) 45-Minute Full Hiring Loops
 */

const ALL_TRACKS: readonly CareerTrackId[] = [
  'software_engineering',
  'business_consulting',
  'healthcare_nhs',
  'global_remote_ops',
  'grad_fellowships',
];

type DossierExpansionSpec = {
  extraPairs: Omit<CareerExecutivePhrasePair, 'id'>[];
  executiveTacticalRule: string;
  quickQuizCheck: {
    question: string;
    options: [string, string, string];
    correctAnswer: string;
    explanation: string;
  };
};

const C7_DOSSIER_EXPANSIONS: Readonly<Record<string, DossierExpansionSpec>> = {
  'c7-d1': {
    executiveTacticalRule:
      'Anchor every architecture choice on a quantified constraint (RPS, p99 latency, or rollback SLA), state the accepted trade-off aloud, and name what breaks first at 10x.',
    quickQuizCheck: {
      question:
        'A Staff Engineer asks why you picked a managed queue over custom polling. Which response scores >= 4.5 BARS?',
      options: [
        'We picked it because everyone uses queues in modern software.',
        'I chose a managed queue to absorb 12,000 RPS flash bursts above our 3,000 RPS gateway limit, accepting 3s async receipt lag to eliminate 22% cart drop-off.',
        'Sorry Sir, I can remove the queue immediately if you dislike it.',
      ],
      correctAnswer:
        'I chose a managed queue to absorb 12,000 RPS flash bursts above our 3,000 RPS gateway limit, accepting 3s async receipt lag to eliminate 22% cart drop-off.',
      explanation:
        'Ties the architectural choice directly to peak throughput constraints, accepted latency cost, and commercial outcome.',
    },
    extraPairs: [
      {
        deferentialOrVagueHabit: 'We made the database queries much faster.',
        executiveReframe: 'I profiled the slow checkout query via EXPLAIN ANALYZE and added a covering composite index, cutting p99 execution time from 1,900 ms to 42 ms across 40,000 daily writes.',
        followUpAnchorLine: 'I rejected denormalizing the ledger table because audit reconciliation complexity outweighed the extra 10 ms savings.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'I am not sure how it behaves under heavy load.',
        executiveReframe: 'At 10x load, our single-row inventory lock would become the first contention hotspot; I would shard stock counters per warehouse and enforce exponential backoff.',
        followUpAnchorLine: 'We can verify that saturation point with a 20-minute staging k6 test.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'My PR is huge because I fixed many things together.',
        executiveReframe: 'I split the schema migration into an additive, zero-downtime PR with a tested rollback script, keeping the API toggle in a second 180-line PR for clean review.',
        followUpAnchorLine: 'Small reversible diffs cut mean time to recovery under 5 minutes.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'Everything was fine locally on my laptop.',
        executiveReframe: 'Staging load testing caught a connection-pool leak that unit tests missed; I capped idle pool timeouts at 30 seconds and added synthetic canary probes.',
        followUpAnchorLine: 'Canary alerts now block production rollout automatically if error rate crosses 0.5 percent.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'Let us rewrite the whole legacy service from scratch.',
        executiveReframe: 'Rather than a risky 6-month rewrite, I recommend a strangler-fig proxy extracting only the bottleneck billing endpoint first in 3 weeks.',
        followUpAnchorLine: 'That captures 80 percent of reliability upside while shipping zero downtime.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'I think the latency is maybe 10 milliseconds.',
        executiveReframe: 'I have not benchmarked cold-start on that regional KMS yet; I will bound it conservatively at 150 ms today and run a 100-request staging probe by 16:00.',
        followUpAnchorLine: 'If actual latency exceeds 250 ms, I will flip to pre-warmed envelope caching.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'Security slowed down our deployment.',
        executiveReframe: 'I integrated automated dependency and secret scanning into CI so security checks run in 45 seconds on every PR instead of blocking release day.',
        followUpAnchorLine: 'That caught 3 high-severity token leaks before merge last quarter.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'Maybe we should add more RAM to the server.',
        executiveReframe: 'Vertical scaling hides the thread-starvation leak caused by 12 percent slow webhook receivers; per-tenant bulkhead queues isolate failures permanently.',
        followUpAnchorLine: 'Circuit breakers pause misbehaving endpoints after 5 consecutive timeouts.',
        speakerGender: 'female',
      },
    ],
  },
  'c7-d2': {
    executiveTacticalRule:
      'Frame every product decision around one North-Star user or revenue metric, state what you explicitly cut to fund it, and back assumptions with funnel evidence.',
    quickQuizCheck: {
      question:
        'Sales asks to cram a bespoke single-client export into your core activation sprint. What is the crisp Product Lead response?',
      options: [
        'We will try to squeeze both in somehow over the weekend.',
        'Self-serve onboarding lifts activation across 100% of signups (+40%), whereas custom export serves 1 account; I recommend shipping onboarding Friday and offering a CSV bridge until Sprint 15.',
        'No, Sales requests are never allowed on our roadmap.',
      ],
      correctAnswer:
        'Self-serve onboarding lifts activation across 100% of signups (+40%), whereas custom export serves 1 account; I recommend shipping onboarding Friday and offering a CSV bridge until Sprint 15.',
      explanation:
        'Uses quantitative opportunity-cost math while solving the single-client deal creatively.',
    },
    extraPairs: [
      {
        deferentialOrVagueHabit: 'Customers asked for a faster button so we built it.',
        executiveReframe: 'User interviews across 22 churned accounts revealed onboarding stalled on missing ERP mapping, not UI speed; fixing connector templates cut setup from 14 days to 3 days.',
        followUpAnchorLine: 'Always diagnose the underlying job-to-be-done before scoping UI tickets.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'We want to improve engagement and retention and revenue.',
        executiveReframe: 'Our single Q3 North-Star metric is Day-30 activated teams, guarded by support-ticket volume per 100 accounts so growth never inflates churn.',
        followUpAnchorLine: 'Every sprint story maps directly to moving that one metric.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'The A/B test looked kind of positive.',
        executiveReframe: 'Across 14,000 sessions over 14 days, Variant B lifted checkout completion by 6.4 percentage points at 99 percent confidence with zero rise in chargebacks.',
        followUpAnchorLine: 'I verified mobile and desktop cohorts separately to confirm no hidden regression.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'I killed the feature because I didn’t like it.',
        executiveReframe: 'I sunset the legacy reports tab after 90-day telemetry showed under 1.8 percent weekly usage while absorbing 18 percent of frontend bug maintenance.',
        followUpAnchorLine: 'I gave affected power users 30 days notice and a one-click CSV migration path.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'We should copy what our biggest competitor launched.',
        executiveReframe: 'Rather than copying competitor feature bloat, our win-loss interviews show buyers switch to us for 10-minute setup; I recommend doubling down on zero-config integrations.',
        followUpAnchorLine: 'Differentiation beats feature-parity chasing on mid-market retention.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'Sorry to push back on your executive idea.',
        executiveReframe: 'That executive workflow is intriguing — before committing 4 sprints, let us run a 5-day clickable prototype test with 8 target buyers to validate willingness to pay.',
        followUpAnchorLine: 'A 5-day validation gate protects engineering capacity while testing bold bets fast.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'Launch went well and everyone was happy.',
        executiveReframe: 'Launch hit 82 percent adoption within 21 days, expanding net dollar retention from 104 percent to 113 percent across 60 enterprise accounts.',
        followUpAnchorLine: 'Our one post-launch miss was mobile tooltip wrapping, patched inside 24 hours.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'Design and Engineering cannot agree on this spec.',
        executiveReframe: 'I ran a 30-minute scope-trimming workshop with Design and Engineering, trading custom animation polish for 5 days earlier launch while preserving full accessibility.',
        followUpAnchorLine: 'Both leads co-signed the revised v1 acceptance criteria on the spot.',
        speakerGender: 'female',
      },
    ],
  },
  'c7-d3': {
    executiveTacticalRule:
      'Lead every consulting turn Answer-First via Minto Pyramid (Recommendation -> 3 Quantified Pillars -> Primary Risk), and hold <= 45s setup during McKinsey PEI probes.',
    quickQuizCheck: {
      question:
        'A McKinsey interviewer interrupts your PEI story after 40 seconds asking "What exact words did you say when the CFO pushed back?" What is the winning move?',
      options: [
        'Restart the entire 2-minute chronological story from the beginning.',
        'Zoom straight into the exact 2-sentence micro-dialogue you spoke, the underlying fear you surfaced, and how it shifted the CFO’s stance.',
        'Say "We all discussed it calmly as a team until everyone agreed."',
      ],
      correctAnswer:
        'Zoom straight into the exact 2-sentence micro-dialogue you spoke, the underlying fear you surfaced, and how it shifted the CFO’s stance.',
      explanation:
        'McKinsey PEI tests authentic personal micro-behavior under interruption — never restart or hide behind "we".',
    },
    extraPairs: [
      {
        deferentialOrVagueHabit: 'We did lots of Excel analysis and found some savings.',
        executiveReframe: 'I built the SKU-level contribution waterfall isolating 14 loss-making lines that dragged gross margin down 340 bps, unlocking $2.8M in immediate annual EBITDA.',
        followUpAnchorLine: 'I validated the price-elasticity assumptions directly with three regional sales directors.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'The client team was very stubborn and uncooperative.',
        executiveReframe: 'The operations director initially resisted SKU cuts fearing plant under-utilization; once I modeled line-changeover downtime savings of 18 percent, he co-presented the plan.',
        followUpAnchorLine: 'Diagnosing the stakeholder’s personal KPI turned opposition into sponsorship.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'Let me walk through all 12 slides before giving our conclusion.',
        executiveReframe: 'Bottom line upfront: hold list price and fund a $180k onboarding sprint rather than cutting price 20 percent — protecting 64 percent margin with 3-month payback.',
        followUpAnchorLine: 'I have structured three supporting pillars and two implementation risks next.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'I guess the market is pretty big.',
        executiveReframe: 'Sizing top-down: 4.5 million urban SMEs times 18 percent digital-payments readiness times $420 annual subscription yields a $340M serviceable market.',
        followUpAnchorLine: 'Let me sense-check that against current merchant transaction volumes.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'Everything in our model is 100% certain.',
        executiveReframe: 'Our base case delivers $4.2M run-rate, and the key sensitivity is carrier fuel inflation; even under a 15 percent fuel spike, net NPV stays positive at $3.1M.',
        followUpAnchorLine: 'Naming the sensitivity boundary pre-empts CFO skepticism immediately.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'Sorry, I made a small arithmetic error earlier.',
        executiveReframe: 'Good catch — correcting that denominator shifts payback from 8 months to 10 months, which stays inside the board’s 12-month hurdle without changing our recommendation.',
        followUpAnchorLine: 'Recovering calmly with the business implication shows partner-ready poise.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'I learned that teamwork is very important.',
        executiveReframe: 'Reflecting on that engagement, I learned to align skeptical middle managers 48 hours before steering committees rather than surprising them in front of their CEO.',
        followUpAnchorLine: 'I applied that pre-wire habit on my next two projects with zero board ambushes.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'We should buy 40 delivery vans to grow fast.',
        executiveReframe: 'Because peak demand runs only 7 weeks, buying 40 vans traps 60 percent of working capital at 55 percent off-peak utilization; a 12-van base plus variable 3PL preserves $840k cash.',
        followUpAnchorLine: 'We would flip toward full owned fleet only once off-peak utilization crosses 82 percent.',
        speakerGender: 'female',
      },
    ],
  },
  'c7-d4': {
    executiveTacticalRule:
      'Use strict dated STARR episodes with reflective system learning on past NHS competency prompts, and pivot immediately to ABCDE + SBAR senior escalation on acute safety stations.',
    quickQuizCheck: {
      question:
        'On an NHS Values MMI station asking "What would you do RIGHT NOW if a post-op patient’s NEWS2 jumps from 2 to 7?", what clears 3/3?',
      options: [
        'Tell a past story about a shift last winter.',
        'Execute immediate ABCDE bedside assessment, administer high-flow oxygen if hypoxic, trigger Sepsis-Six/senior escalation via crisp SBAR, and reassure the patient calmly.',
        'Wait 2 hours to repeat observations before troubling the registrar.',
      ],
      correctAnswer:
        'Execute immediate ABCDE bedside assessment, administer high-flow oxygen if hypoxic, trigger Sepsis-Six/senior escalation via crisp SBAR, and reassure the patient calmly.',
      explanation:
        'Acute clinical stations test immediate ABCDE + SBAR patient-safety escalation — never delay or drift into unrelated past anecdotes.',
    },
    extraPairs: [
      {
        deferentialOrVagueHabit: 'I always follow clinical guidelines carefully.',
        executiveReframe: 'During a winter on-call last November, I identified a rising NEWS2 of 7 on Bay 4, initiated Sepsis-Six within 25 minutes, and escalated via SBAR to the medical registrar.',
        followUpAnchorLine: 'Reflecting afterward, I helped introduce pre-stocked night sepsis grab-boxes cutting ward delays by 12 minutes.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'The patient was being difficult and refusing medicine.',
        executiveReframe: 'Recognizing Mr. Patel’s anxiety about side effects, I paused to explore his concerns empathetically, explained the stroke-prevention benefit in plain terms, and agreed on a follow-up check.',
        followUpAnchorLine: 'Respecting autonomy and shared decision-making improved his adherence without confrontation.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'I would guess half the renal dose if unsure.',
        executiveReframe: 'I never guess high-risk dosing under pressure; I would check the eGFR trend, verify the BNF and Renal Drug Handbook, and confirm with our on-call specialist pharmacist.',
        followUpAnchorLine: 'Recognizing safe scope limits protects patients from avoidable toxicity.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'My junior colleague made a charting error.',
        executiveReframe: 'When I spotted a duplicate insulin prescription before administration, I corrected it immediately with the prescriber privately, logged a non-punitive Datix, and shared the learning at handover.',
        followUpAnchorLine: 'Just-culture feedback protects both patient safety and team psychological safety.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'I did an audit once during training.',
        executiveReframe: 'I led a two-cycle Plan-Do-Study-Act discharge audit across 120 patients, adding an EHR medication-reconciliation checklist that cut GP discrepancies from 19 percent to 4 percent.',
        followUpAnchorLine: 'Closing Cycle 2 proved the safety improvement held across junior-doctor changeover.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'Virtual clinics are cheaper so move everyone online.',
        executiveReframe: 'I recommend virtual follow-ups for stable medication reviews while explicitly protecting face-to-face appointments for elderly, sensory-impaired, or digitally excluded patients.',
        followUpAnchorLine: 'Monitoring DNA rates monthly ensures efficiency never widens health inequalities.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'The surgical registrar said discharge so I stayed quiet.',
        executiveReframe: 'I acknowledged bed pressures while flagging Mrs. Khan’s 28 mmHg postural blood-pressure drop, proposing IV hydration and a joint 16:00 review before safe discharge.',
        followUpAnchorLine: 'Objective clinical obs turn hierarchy into collaborative patient advocacy.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'I want to join the NHS for better training.',
        executiveReframe: 'This Trust’s multidisciplinary frailty hub and structured clinical-governance appraisals align directly with my discharge-safety audit work and long-term acute-medicine career.',
        followUpAnchorLine: 'I look forward to contributing immediately to safe winter patient flow.',
        speakerGender: 'male',
      },
    ],
  },
  'c7-d5': {
    executiveTacticalRule:
      'Write and speak asynchronously in BLUF order: Status Colour (Green/Amber/Red) in Line 1, 3 crisp bullets with metrics, and an explicit owner + UTC deadline.',
    quickQuizCheck: {
      question:
        'Which Slack opener eliminates 24-hour cross-timezone ping-pong across Lahore, London, and Austin?',
      options: [
        'Hi, are you there? Quick question when you have a minute.',
        'Decision needed by 14:00 UTC: enable 250 req/min rate limit for Beta (recommended from peak logs). Reply thumbs-up if aligned; otherwise I ship at 14:00.',
        'Yesterday morning I opened Slack and checked several dashboards for four hours.',
      ],
      correctAnswer:
        'Decision needed by 14:00 UTC: enable 250 req/min rate limit for Beta (recommended from peak logs). Reply thumbs-up if aligned; otherwise I ship at 14:00.',
      explanation:
        'Self-contained BLUF decision asks with a clear default action eliminate async round-trip delays.',
    },
    extraPairs: [
      {
        deferentialOrVagueHabit: 'Can we jump on a quick 30-minute call to align?',
        executiveReframe: 'I wrote a 5-line async brief with two options and my recommendation — please drop a quick comment by 15:00 UTC so we save everyone a cross-timezone call.',
        followUpAnchorLine: 'Happy to jump on a focused 10-minute huddle only if Option B needs live debate.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'Here are 300 lines of raw error logs for you to check.',
        executiveReframe: 'Impact: 42 duplicate EU invoice tickets since 09:00 UTC. Root cause: gateway retry timeout. Owner: @EngOps for hotfix ETA by 15:00 UTC (raw logs attached in thread).',
        followUpAnchorLine: 'Keeping main channel threads clean cuts incident triage time in half.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'I finished my work yesterday and have no blockers.',
        executiveReframe: 'Status Green: shipped 18 P1 enterprise resolutions 20 minutes under SLA; next up is automating duplicate ticket merges by 17:00 UTC.',
        followUpAnchorLine: 'Zero blockers today; handoff notes updated in Zendesk.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'Nobody from the US shift told us what happened.',
        executiveReframe: 'I added a 4-field mandatory handoff summary in our CRM so every EMEA-to-AMER transfer carries reproduction steps, SLA timer, and next action.',
        followUpAnchorLine: 'That single gate cut handoff SLA breaches by 78 percent inside 3 weeks.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'Please let me know your thoughts whenever you can.',
        executiveReframe: 'FYI only (no action needed): Q2 global SLA reached 96.4 percent across 1,200 tickets while onboarding cycle time dropped from 11 days to 5 days.',
        followUpAnchorLine: 'Explicitly marking "FYI only" respects executive attention.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'I am working very hard from home every day.',
        executiveReframe: 'Weekly Ops Scorecard posted in #exec-updates: 96.4% SLA, 92% CSAT, 35 specialist hours saved via billing macros, and 1 Amber watch-item on May release overtime.',
        followUpAnchorLine: 'High-signal async digests make remote impact unmistakably visible.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'Sorry to ping you late at night.',
        executiveReframe: 'Scheduled this message for your 09:00 local start: 3 priority renewal risks ranked by ARR with pre-drafted mitigation emails ready for your review.',
        followUpAnchorLine: 'Respecting timezone boundaries builds durable remote team trust.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'We missed SLA because there were too many tickets.',
        executiveReframe: '58 percent of US-morning chat spikes were routine billing resets; shipping 2 self-serve guides deflects 60 percent of volume and restores CSAT above 92 percent.',
        followUpAnchorLine: 'Root-cause slicing beats asking blindly for night-shift headcount.',
        speakerGender: 'female',
      },
    ],
  },
  'c7-d6': {
    executiveTacticalRule:
      'Escalate bad news early while schedule buffer still exists, lead in active voice (zero "mistakes were made"), and arrive with 2 tested options plus a clear recommendation.',
    quickQuizCheck: {
      question:
        'You discover a banking format error 72 hours before monthly payroll. What earns highest executive trust?',
      options: [
        'Stay silent and hope to fix it alone overnight.',
        'Flag the 14-account risk immediately, confirm 10 are already validated, and ask Finance by Thursday 12:00 to approve a clean staged wire for the final 4 accounts.',
        'Send a vague note saying "mistakes were made with payroll files".',
      ],
      correctAnswer:
        'Flag the 14-account risk immediately, confirm 10 are already validated, and ask Finance by Thursday 12:00 to approve a clean staged wire for the final 4 accounts.',
      explanation:
        'Early transparency paired with verified containment gives leadership calm decision options before cutoffs close.',
    },
    extraPairs: [
      {
        deferentialOrVagueHabit: 'A bug appeared in production somehow.',
        executiveReframe: 'I isolated a null-token regression from build 4.19 affecting 8 percent of sign-ins; I rolled back within 6 minutes and verified error rates returned to 0.01 percent.',
        followUpAnchorLine: 'Postmortem and automated regression guard will post by tomorrow 14:00 UTC.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'Maybe we can hide the edge case until next week.',
        executiveReframe: 'Shipping with a known 15-minute session-revocation gap risks SOC-2 breach; I already verified a 1-day staging fix with 6 ms overhead so we launch securely on time.',
        followUpAnchorLine: 'Fixing early costs 1 day; an emergency post-launch security patch costs 2 weeks and trust.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'The vendor API went down so nothing can be done.',
        executiveReframe: 'Vendor A hit a 2% error threshold at 10:12 UTC; I triggered failover to Vendor B ($0.35/check) keeping 100 percent KYC compliance intact with zero onboarding freeze.',
        followUpAnchorLine: 'I never relax compliance floors to protect vanity speed metrics.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'Sorry Sir, we might slip the board deck.',
        executiveReframe: 'Flagging an 11 percent ($1.9M) CRM-vs-ERP bookings gap 4 days ahead of board freeze; I already built the reconciliation bridge and recommend aligning with the CFO tomorrow morning.',
        followUpAnchorLine: 'Surfacing discrepancies privately ahead of the board prevents public ambushes.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'Everyone is panicking on the incident channel.',
        executiveReframe: 'I am taking Incident Commander role: Ali owns rollback, Sara owns status-page customer comms, and I will post verified updates every 15 minutes until Green.',
        followUpAnchorLine: 'Clear role assignment cuts chaotic Slack noise immediately.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'The timeline slipped because requirements kept changing.',
        executiveReframe: 'Mid-sprint tax-rule changes added 3 days of work; I recommend locking scope Option A (core billing Friday + tax add-on Wednesday) so QA stability stays intact.',
        followUpAnchorLine: 'Objective scope math replaces finger-pointing cleanly.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'We should probably review our monitoring someday.',
        executiveReframe: 'Because silent retries hid the queue lag for 40 minutes, I added a dead-letter PagerDuty alert firing whenever queue age exceeds 120 seconds.',
        followUpAnchorLine: 'Every incident closes with one automated systemic guardrail.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'I did not tell leadership because I did not want to worry them.',
        executiveReframe: 'Escalating Amber risks 72 hours early lets leadership trade scope or budget calmly rather than absorbing an unrecoverable Red surprise on launch day.',
        followUpAnchorLine: 'Psychological safety thrives on early transparent signals.',
        speakerGender: 'female',
      },
    ],
  },
  'c7-d7': {
    executiveTacticalRule:
      'Never fold silently ("I will work all weekend") or refuse bluntly ("No"). Affirm the shared goal, lay out objective capacity math ("If we add X, Y shifts"), and ask which priority wins.',
    quickQuizCheck: {
      question:
        'A VP pushes to squeeze a 14-hour SSO build into an already-full Friday launch sprint. What holds quality and goodwill simultaneously?',
      options: [
        'No worries, I will skip tests and work all weekend to fit both.',
        'Billing consumes 100% of our 16 remaining hours; if we add SSO now, billing shifts to Wednesday — or I can ship billing Friday and hand Sales a staging SSO demo Monday.',
        'That is not in my job description so I refuse.',
      ],
      correctAnswer:
        'Billing consumes 100% of our 16 remaining hours; if we add SSO now, billing shifts to Wednesday — or I can ship billing Friday and hand Sales a staging SSO demo Monday.',
      explanation:
        'Transparent capacity math plus a creative Option C bridge protects security and helps Sales close.',
    },
    extraPairs: [
      {
        deferentialOrVagueHabit: 'No worries, I will just do both overnight.',
        executiveReframe: 'The CRM cutover requires 100 percent focus tonight to protect 1,400 live workflows; I can send your 3-metric snapshot by 08:30 AM and finish the full 12-month dashboard Thursday.',
        followUpAnchorLine: 'Which 3 exact cohort metrics matter most for your 09:00 call?',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'Sure, add 40 extra survey questions if you like.',
        executiveReframe: 'Adding 40 questions pushes interviews to 60 minutes, which pilots show triggers 30 percent drop-off; let us embed your top 5 screening questions now to protect clean data.',
        followUpAnchorLine: 'Which 5 questions carry highest priority for your next donor proposal?',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'Whatever you decide is fine with me.',
        executiveReframe: 'Both paths are viable, and based on $240k overnight staffing cost, I strongly recommend Option B (10-minute phone SLA strictly for P1 outages) to keep deal margin above 72 percent.',
        followUpAnchorLine: 'Happy to join a 10-minute call with their CTO to frame that tier positively.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'Fine, we will double-book 7-minute complex clinic slots.',
        executiveReframe: 'Cutting complex reviews to 7 minutes compromises safe prescribing; I can see the 2 urgent referrals today and book the 4 routine reviews into Tuesday’s pharmacist list.',
        followUpAnchorLine: 'All 6 patients are safely seen within 4 working days with zero safety compromise.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'You are wrong about centralizing every API.',
        executiveReframe: 'I agree with unifying CRUD schemas; load traces show an extra GraphQL hop adds 42 ms on 18,000 RPS fraud scoring, so I propose keeping fraud on gRPC with shared contracts.',
        followUpAnchorLine: 'Let us benchmark one non-critical service for 5 days to settle overhead objectively.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'Sorry to interrupt, maybe we could check later.',
        executiveReframe: 'Quick scope check before we lock Q3: adding mobile offline sync pushes international payments out 3 weeks — let us confirm priority explicitly right now.',
        followUpAnchorLine: 'Confirming trade-offs in writing prevents mid-quarter friction.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'The client wants 8 extra country benchmarks by Thursday.',
        executiveReframe: 'To keep Thursday’s Steering Committee board-grade, I recommend locking bulletproof pricing plus a verified 2-country directional snapshot Thursday and launching the full 8-country sprint Monday.',
        followUpAnchorLine: 'Protecting accuracy guards both the Client VP and our credibility.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'I am too busy to help your team.',
        executiveReframe: 'My current sprint is fully allocated to Friday’s audit freeze; I can block 2 hours next Tuesday morning or share our self-serve runbook right now if urgent.',
        followUpAnchorLine: 'Offering a concrete next window keeps cross-team goodwill high.',
        speakerGender: 'female',
      },
    ],
  },
  'c7-d8': {
    executiveTacticalRule:
      'Separate ego from work artifacts during blunt critique ("Good catch — fair point"), and advocate for promotion neutrally via 3 quantified wins + 2 written calibration milestones.',
    quickQuizCheck: {
      question:
        'Your manager says "Your delivery is strong, but Staff promotion needs cross-team visibility." What is your best Day-90 1-on-1 move?',
      options: [
        'Say "Okay, whatever you think is fair whenever you feel ready."',
        'Propose two concrete Q3 milestones (owning the 3-squad Auth RFC by Aug 15 + leading 2 architecture reviews) and ask to align on those as Q4 calibration criteria.',
        'Argue that you already deserve Staff without new scope.',
      ],
      correctAnswer:
        'Propose two concrete Q3 milestones (owning the 3-squad Auth RFC by Aug 15 + leading 2 architecture reviews) and ask to align on those as Q4 calibration criteria.',
      explanation:
        'Translating qualitative feedback into dated, written milestones gives your manager unmistakable calibration proof.',
    },
    extraPairs: [
      {
        deferentialOrVagueHabit: 'Respected Sir, please forgive my terrible code.',
        executiveReframe: 'Good catch on mixing schema migration with API changes — I will split this into two clean reversible PRs by 15:00 today and added a 300-line diff check to my checklist.',
        followUpAnchorLine: 'Is there a specific lock-timeout threshold you want enforced?',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'We all worked hard and things went okay.',
        executiveReframe: 'In my first 90 days I cut checkout p99 latency from 4.1s to 0.7s, eliminated duplicate webhook charges, and mentored two mid-level engineers through zero-incident releases.',
        followUpAnchorLine: 'Objective metrics equip your manager cleanly without sounding boastful.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'Nobody told me my slides were too cluttered.',
        executiveReframe: 'Sharp feedback — pulling the $3.2M recommendation onto Slide 1 will land far faster with the CEO. I will send a 5-bullet storyboard in 25 minutes for a quick sanity check.',
        followUpAnchorLine: 'Fast mid-stream alignment prevents wasted late-night rework.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'I do not want to bother you about my career growth.',
        executiveReframe: 'I want to build toward Senior Manager scope in H2; publishing a 5-line Friday Ops Scorecard and owning APAC-EMEA capacity forecasting would stretch me directly into that bar.',
        followUpAnchorLine: 'Can we revisit both deliverables at Day-180 calibration?',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'That criticism feels unfair because I was tired.',
        executiveReframe: 'Fair point — burying the escalation ceiling slowed morning handover. I am switching to a 4-line SBAR card pre-filled at 07:30 and would appreciate a spot check Friday.',
        followUpAnchorLine: 'Owning system habits beats defending fatigue.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'I hope I can maybe be co-author if you allow.',
        executiveReframe: 'I validated all 400 baseline surveys at 98 percent accuracy and built the replication package; if I deliver the econometric appendix March 10 and brief March 28, can we lock co-authorship?',
        followUpAnchorLine: 'Linking credit directly to dated publication deliverables feels crisp and fair.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'Everything is going fine on my end.',
        executiveReframe: 'Two highlights and one coaching ask for today’s 1-on-1: onboarding SLA hit 96 percent, the billing macro is live, and I want your feedback on my executive brief structure.',
        followUpAnchorLine: 'Driving your own 1-on-1 agenda signals proactive ownership.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'My thesis chapter is basically done already.',
        executiveReframe: 'Fair catch on overclaiming causality — by Friday 14:00 I will submit revised conditional-association language, a propensity-score balance table, and a 1-page limitations appendix.',
        followUpAnchorLine: 'Treating tough feedback as a quality upgrade accelerates mastery.',
        speakerGender: 'male',
      },
    ],
  },
  'c7-d9': {
    executiveTacticalRule:
      'Pair genuine excitement with objective market benchmarks and role impact, ask "How close can we get to [Anchor]?", and pivot to sign-on, equity, stipend, or 6-month review if base is capped.',
    quickQuizCheck: {
      question:
        'Recruiter pushes back: "Our Q2 base band is tight — would you accept $115k as-is?" Which Turn 2 line protects your value without burning goodwill?',
      options: [
        'Sorry for asking! Whatever you think is fair I accept right now.',
        'I appreciate base-band transparency — if base caps around $124k, could we bridge via a $12k sign-on bonus, equity uplift, or written 6-month milestone review?',
        'Increase base to $140k by tonight or I am rejecting immediately.',
      ],
      correctAnswer:
        'I appreciate base-band transparency — if base caps around $124k, could we bridge via a $12k sign-on bonus, equity uplift, or written 6-month milestone review?',
      explanation:
        'Collaboratively unlocks separate non-base budgets while holding firm peer poise.',
    },
    extraPairs: [
      {
        deferentialOrVagueHabit: 'Respected Sir, sorry to ask about salary.',
        executiveReframe: 'I am thrilled about leading the checkout architecture; based on 5 years of distributed-systems scope and $128k–$136k market data, how close can we get to $132,000 base?',
        followUpAnchorLine: 'Zero apologies — compensation is a normal, collaborative value alignment.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'Budget is tight so I will just accept the initial number.',
        executiveReframe: 'I respect cohort base parity at £76,000; could we bridge Year-1 total compensation via a £10,000 signing bonus, £4,000 relocation support, or a 6-month progression review?',
        followUpAnchorLine: 'Non-base levers frequently carry separate approval flexibility.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'I know local salaries in Pakistan are lower so $62k is fine.',
        executiveReframe: 'Anchoring strictly on the global revenue value I am delivering — protecting $1.1M in renewal SLA across three timezones — market benchmarks sit at $68k–$75k; how close can we get to $72k?',
        followUpAnchorLine: 'Anchor on global role impact, never local legacy pay.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'HR put me on entry NHS nodal point so I cannot ask.',
        executiveReframe: 'Under NHS Terms and Conditions, prior verified equivalent acute practice can be credited; I have prepared my 48-month service certificates for HR to assess Nodal Point 2 and relocation.',
        followUpAnchorLine: 'Proactive documentation makes HR reassessment straightforward.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'I cannot afford tuition so I will decline quietly.',
        executiveReframe: 'This program is my first choice; given my competing 75% funding offer and Stata/Python fieldwork track record, could we explore a merit top-up or paid 10-hour Research Assistantship?',
        followUpAnchorLine: 'Highlighting immediate lab contribution unlocks hidden fellowship stipends.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'I have another offer so match it or I leave.',
        executiveReframe: 'To be transparent, I hold a competing offer at $130,000, though your engineering team is my strong preference — if we can bridge close to that range, I am ready to sign Thursday.',
        followUpAnchorLine: 'Signals clear preference while letting competing market data do the heavy lifting.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'Give me a number first, I don’t know what to say.',
        executiveReframe: 'Before locking on a single number, I would love to learn the full scope and target compensation band budgeted for this role so we confirm alignment early.',
        followUpAnchorLine: 'Invites the recruiter’s range first without sounding evasive.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'Okay I will verbally accept right now without reading benefits.',
        executiveReframe: 'I am very excited about the updated package — once you email the written offer detailing base, sign-on, equity vesting, and review milestones, I will review and sign within 24 hours.',
        followUpAnchorLine: 'Always confirm every negotiated lever cleanly in writing.',
        speakerGender: 'female',
      },
    ],
  },
  'c7-d10': {
    executiveTacticalRule:
      'Link verified grassroots execution -> exact named degree modules/faculty -> a measurable 5-year home-country outcome, and welcome Socratic objections with steelman honesty.',
    quickQuizCheck: {
      question:
        'A Chevening/Fulbright professor cites a 2025 working paper you have not read. What preserves peak academic credibility?',
      options: [
        'Nod enthusiastically and pretend you read it.',
        'State honestly in 1 sentence that you have not read it yet, engage its core mechanism using your field data, and note it on your pre-term reading list.',
        'Apologize profusely and change the topic.',
      ],
      correctAnswer:
        'State honestly in 1 sentence that you have not read it yet, engage its core mechanism using your field data, and note it on your pre-term reading list.',
      explanation:
        'Senior academics test intellectual integrity; honest synthesis turns a gap into authentic graduate-study fit.',
    },
    extraPairs: [
      {
        deferentialOrVagueHabit: 'I want to gain international exposure and broaden my horizons.',
        executiveReframe: 'My 140-merchant customs clinic cut paperwork rejections 34 percent; the GovTech Lab and Trade Econometrics modules directly equip me to cut SME export delays from 21 days to 7 days.',
        followUpAnchorLine: 'Specific modules + measurable national impact beat generic exposure clichés.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'Yes, of course I read that 2025 paper carefully.',
        executiveReframe: 'I have not read that 2025 working paper yet — if it shows subsidies stall without local accountability, that echoes my rural fieldwork and directly motivates my proposed hybrid governance test.',
        followUpAnchorLine: 'Honest engagement beats fabricated citation bluffing every single time.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'My app worked in 10 city schools so it will work in 500 villages.',
        executiveReframe: 'Scaling from 10 urban schools to 500 rural schools breaks connectivity (64% offline) and coaching first; my scale design uses offline APK caching and district peer-teacher champions.',
        followUpAnchorLine: 'Anticipating field bottlenecks proves realistic policy leadership.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'I will deny control-group mothers nutrition vouchers for a pure RCT.',
        executiveReframe: 'Because denying eligible mothers is ethically blocked, I designed a stepped-wedge staggered rollout evaluated via Difference-in-Differences with 24 months of parallel pre-trend checks.',
        followUpAnchorLine: 'Balancing causal rigor with field ethics earns top methodology scores.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'I will survey all 36 districts online in 6 months.',
        executiveReframe: 'On a £45,000 budget, a stratified 4-district mixed-methods study of 320 households with female local enumerators delivers 80 percent power without rural digital selection bias.',
        followUpAnchorLine: 'Depth and validity always outscore shallow vanity breadth.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'If the minister changes, my project will probably fail.',
        executiveReframe: 'To survive political turnover, I anchor pilots inside independent trade chambers and provincial district registries rather than depending on a single federal appointee.',
        followUpAnchorLine: 'Institutional durability is a core scholarship panel criterion.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'I will give everyone technical equations on flood risk.',
        executiveReframe: 'Translating hydrological models into plain-Urdu 18-hour alert tiers and reinforcing 3 priority embankments protects 68 percent of high-risk homes for 35 percent of budget.',
        followUpAnchorLine: 'Public leadership bridges academic depth into community action.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'Networking means collecting LinkedIn connections.',
        executiveReframe: 'True coalition-building meant pairing district engineers, women-led household reps, and local technicians to audit 15 percent of solar installations transparently each quarter.',
        followUpAnchorLine: 'Concrete multi-stakeholder trust defines Chevening networking.',
        speakerGender: 'male',
      },
    ],
  },
  'c7-d11': {
    executiveTacticalRule:
      'Acknowledge client business impact first without shifting blame to vendors, state the concrete workaround + timestamped ETA, and close with a written root-cause prevention note.',
    quickQuizCheck: {
      question:
        'An enterprise CFO is furious after a 2-week bug threatens their $180k Q4 renewal. What de-escalates best without giving away margin blindly?',
      options: [
        'Immediately offer a blanket 35% discount to stop the call.',
        'Own the disruption cleanly, walk through Thursday’s permanent hotfix with 99.95% synthetic monitoring, and schedule a joint engineering stability review.',
        'Explain that the bug was actually caused by an upstream cloud vendor.',
      ],
      correctAnswer:
        'Own the disruption cleanly, walk through Thursday’s permanent hotfix with 99.95% synthetic monitoring, and schedule a joint engineering stability review.',
      explanation:
        'Enterprise buyers value verified reliability proof and executive ownership far more than knee-jerk discounting.',
    },
    extraPairs: [
      {
        deferentialOrVagueHabit: 'Stop yelling, our engineers are already trying.',
        executiveReframe: 'I understand your quarter-end billing close is on the line right now. Here is our live recovery path: our manual bridge processes your batch within 30 minutes while Engineering validates the permanent fix.',
        followUpAnchorLine: 'I will stay directly on this call until your first batch confirms green.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'We will give every customer 25% off right away.',
        executiveReframe: 'Five of our top six accounts prioritize stability guarantees over fee credits; I recommend executive root-cause briefings and 99.95% SLA monitoring, reserving targeted 10% credits strictly for breached uptime.',
        followUpAnchorLine: 'Protects $240,000 in renewal ARR while rebuilding genuine trust.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'Let me guess your APAC churn numbers live.',
        executiveReframe: 'Our verified APAC aggregate retention is 93.4 percent; rather than guessing the tier slice live, I will post the exact verified CRM export in #exec-ops within 30 minutes.',
        followUpAnchorLine: 'Never invent live numbers in front of an executive client or COO.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'That is not my department, please email billing.',
        executiveReframe: 'I am looping in our Billing Lead directly on this thread with your invoice ID so you do not have to repeat context, and I will confirm resolution before 16:00 UTC.',
        followUpAnchorLine: 'Warm single-owner handoffs eliminate customer frustration.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'Our SLA slipped because you sent messy data.',
        executiveReframe: 'Looking at our last 30 handoffs, missing billing prerequisites caused 70 percent of delays; I built a 5-field pre-flight check that cuts your go-live time from 11 days to 5 days.',
        followUpAnchorLine: 'Framing intake discipline around faster client go-live wins instant buy-in.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'We promise no bug will ever happen again.',
        executiveReframe: 'While no complex platform eliminates every future edge case, our new staging canary gate and automated rollback guarantee any anomaly detects and recovers under 5 minutes.',
        followUpAnchorLine: 'Credible engineering guardrails outperform unrealistic zero-bug promises.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'Please wait patiently until next week.',
        executiveReframe: 'While permanent API pagination ships Thursday 14:00 UTC, I have enabled a daily scheduled export today so your finance analysts have zero reporting interruption.',
        followUpAnchorLine: 'Always pair an engineering ETA with an immediate bridge workaround.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'Thank you for your patience, ticket closed.',
        executiveReframe: 'Your batch processed 100 percent cleanly at 14:22 UTC; I have attached our 1-page root-cause note and preventive monitor link — reply anytime if you want a 10-minute walk-through.',
        followUpAnchorLine: 'Closed-loop follow-through turns outages into long-term renewals.',
        speakerGender: 'male',
      },
    ],
  },
  'c7-d12': {
    executiveTacticalRule:
      'Replace hierarchical honorifics ("Respected Sir") and self-deprecating apologies with warm peer greetings, crisp 75s Present-Past-Future hooks, and strategic reverse-interview questions.',
    quickQuizCheck: {
      question:
        'At the end of a 45-minute hiring panel, the Hiring Manager asks "What questions do you have for me?" What leaves the strongest closing impression?',
      options: [
        'No Sir, everything is totally clear — did I pass?',
        'Ask what separates a solid 6-month performer from an exceptional one and which trade-off matters most to the team this quarter.',
        'Ask how many vacation days you can take in Month 1.',
      ],
      correctAnswer:
        'Ask what separates a solid 6-month performer from an exceptional one and which trade-off matters most to the team this quarter.',
      explanation:
        'High-signal reverse questions demonstrate immediate ownership mindset and executive peer parity.',
    },
    extraPairs: [
      {
        deferentialOrVagueHabit: 'My name is Ali, I graduated in 2019, then I joined Company A...',
        executiveReframe: 'Today I lead backend reliability across a 40,000-order checkout platform where I cut p99 latency 82 percent; previously I built payment pipelines, and I am excited to bring that scale discipline here.',
        followUpAnchorLine: 'Present -> Past -> Future lands your value inside 45 seconds.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'Honorable panel, I am very grateful for your mercy.',
        executiveReframe: 'Good morning everyone — thanks for making time today. I enjoyed reading your latest engineering reliability blog and look forward to diving into the role.',
        followUpAnchorLine: 'Warm peer parity sets an immediate collaborative tone.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'Sorry, my audio cut for two seconds, I am so embarrassed.',
        executiveReframe: 'Quick check — audio dipped briefly on my side; let me restate that metric cleanly: p99 latency fell from 4.1 seconds to 0.7 seconds.',
        followUpAnchorLine: 'Recover from tech glitches neutrally in 3 seconds flat.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'I am a very hard-working and passionate team player.',
        executiveReframe: 'I bring calm execution under ambiguous deadlines — for example, cutting enterprise onboarding from 11 days to 5 days across three timezones without adding headcount.',
        followUpAnchorLine: 'Replace personality adjectives with one concrete proof point.',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'Sorry if my answer was too long, Sir.',
        executiveReframe: 'I will pause there to make sure I answered the core of your question — would you like me to zoom in on the trade-off math or the stakeholder alignment next?',
        followUpAnchorLine: 'Confident check-ins invite dialogue instead of apologizing.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'I can do anything you assign me, I have no preference.',
        executiveReframe: 'I am flexible where the team needs support most, and my highest immediate ROI is owning ambiguous high-reliability workflows where structured metrics drive fast wins.',
        followUpAnchorLine: 'Clear value focus reads far stronger than "I will do anything".',
        speakerGender: 'female',
      },
      {
        deferentialOrVagueHabit: 'Why did you ask me that tricky question?',
        executiveReframe: 'That is a sharp constraint — let me break my answer into two parts: first the immediate risk containment, and second the longer-term safeguard.',
        followUpAnchorLine: 'Appreciating hard probes buys 2 seconds of poise and signals seniority.',
        speakerGender: 'male',
      },
      {
        deferentialOrVagueHabit: 'Thank you Sir, kindly consider me favorably.',
        executiveReframe: 'Thanks again for an energizing conversation — hearing how you balance speed and safety confirmed my excitement for this team. Looking forward to next steps!',
        followUpAnchorLine: 'Warm, confident, zero-begging sign-off.',
        speakerGender: 'female',
      },
    ],
  },
};

export function buildAuthoredCareerPhrasebookDossiers(
  baseDossiers: readonly CareerPhrasebookDossierSlot[]
): CareerPhrasebookDossierSlot[] {
  return baseDossiers.map((base) => {
    const exp = C7_DOSSIER_EXPANSIONS[base.id];
    const extraWithIds: CareerExecutivePhrasePair[] = (exp?.extraPairs ?? []).map(
      (p, idx) => ({
        id: `${base.id}-p${base.previewPairs.length + idx + 1}`,
        ...p,
      })
    );
    return {
      ...base,
      pairs: [...base.previewPairs, ...extraWithIds],
      executiveTacticalRule:
        exp?.executiveTacticalRule ??
        'Lead with concrete evidence, active personal ownership, and calm peer parity across every global workplace turn.',
      quickQuizCheck: exp?.quickQuizCheck,
      contentStatus: 'authored',
    };
  });
}

/* ============================================================================
 * C8-M1 — 12 Canonical EG-CAR-01..12 Spaced Recall Diagnostic Baseline Drills
 * ========================================================================== */

export const CAREER_DIAGNOSTIC_BASELINE_DRILLS: readonly CareerDiagnosticBaselineDrill[] =
  [
    {
      itemKey: 'baseline-eg-car-01',
      lessonId: 'c2-l2',
      moduleCode: 'C2',
      errorGenomeId: 'eg_car_01_collective_we_masking',
      question:
        'A Bar-Raiser asks what YOU personally did during an outage. Which phrasing eliminates EG-CAR-01 Collective "We"-Masking?',
      options: [
        '"I isolated the unindexed query, rejected a risky cache rewrite, and shipped the composite index cutting p99 from 4.1s to 0.7s."',
        '"We all stayed up together and our squad worked really hard to make things smooth."',
        '"Everyone on our team collaborated closely so the system improved."',
        '"We discussed many ideas in our standup and our group decided on a fix."',
      ],
      correctAnswer:
        '"I isolated the unindexed query, rejected a risky cache rewrite, and shipped the composite index cutting p99 from 4.1s to 0.7s."',
      explanation:
        'Bar-Raiser committees score individual ownership non-compensatorily; isolate exact personal "I" decisions cleanly.',
      coreBridgeLessonId: 'u7-l2',
      coreBridgeLabel: 'Unit 7: Active Precision Paraphrasing',
    },
    {
      itemKey: 'baseline-eg-car-02',
      lessonId: 'c2-l3',
      moduleCode: 'C2',
      errorGenomeId: 'eg_car_02_result_metric_amputation',
      question:
        'You do not remember the exact percentage saved on a 2024 project during redline prep. What avoids EG-CAR-02 WITHOUT fabricating numbers?',
      options: [
        'Insert an honest [VERIFY METRIC: check Q3 Jira latency logs] tag during prep and verify real baseline-to-after deltas before the call.',
        'Invent an impressive-sounding "47.3% speedup" so the story sounds stronger.',
        'End the story with "everyone on the team was really happy with it."',
        'Omit the Result section completely.',
      ],
      correctAnswer:
        'Insert an honest [VERIFY METRIC: check Q3 Jira latency logs] tag during prep and verify real baseline-to-after deltas before the call.',
      explanation:
        'Zero-fabrication honesty protects Bar-Raiser integrity while ensuring you bring verifiable before-to-after metrics on interview day.',
      coreBridgeLessonId: 'u14-l2',
      coreBridgeLabel: 'Unit 14: Linking Action to Measurable Result',
    },
    {
      itemKey: 'baseline-eg-car-03',
      lessonId: 'c2-l1',
      moduleCode: 'C2',
      errorGenomeId: 'eg_car_03_chronological_backstory_bloat',
      question:
        'Under the 20/60/20 behavioral time budget on a 2-minute answer, how long should Situation + Stakes last?',
      options: [
        '20–25 seconds maximum (2 crisp sentences), leaving 80% of airtime for personal Actions and quantified Results.',
        '75 seconds explaining company history, team structure, and your degree.',
        '100 seconds setting context with 20 seconds for actions.',
        'Skip Situation entirely so nobody knows the stakes.',
      ],
      correctAnswer:
        '20–25 seconds maximum (2 crisp sentences), leaving 80% of airtime for personal Actions and quantified Results.',
      explanation:
        'Capping setup <= 25s cures EG-CAR-03 and lets your personal judgment dominate the interviewer’s scorecard.',
      coreBridgeLessonId: 'u6-l1',
      coreBridgeLabel: 'Unit 6: Structured 3-Part Delivery',
    },
    {
      itemKey: 'baseline-eg-car-04',
      lessonId: 'c4-l5',
      moduleCode: 'C4',
      errorGenomeId: 'eg_car_04_hypothetical_generalization_drift',
      question:
        'An NHS panel asks: "Tell us about a time you raised a patient-safety concern." Which opening cures EG-CAR-04?',
      options: [
        '"Last November on Acute Medicine Bay 3, I spotted an unsigned anticoagulation chart before handover and immediately paused dispensing..."',
        '"Usually I always prioritize patient safety and would normally report any mistake right away."',
        '"In theory, good clinicians should follow hospital policies whenever risks arise."',
        '"I believe safety is the most important NHS value for every healthcare worker."',
      ],
      correctAnswer:
        '"Last November on Acute Medicine Bay 3, I spotted an unsigned anticoagulation chart before handover and immediately paused dispensing..."',
      explanation:
        'Past-behavior questions require one concrete dated episode under STARR — hypothetical philosophy caps NHS scores <= 1/3.',
      coreBridgeLessonId: 'u13-l2',
      coreBridgeLabel: 'Unit 13: Concrete Evidence & Option Comparisons',
    },
    {
      itemKey: 'baseline-eg-car-05',
      lessonId: 'c4-l1',
      moduleCode: 'C4',
      errorGenomeId: 'eg_car_05_rehearsed_script_probe_collapse',
      question:
        'How do you prevent EG-CAR-05 Script Collapse when a skeptical Bar-Raiser asks "Why did you reject Option B, and what breaks at 10x?"',
      options: [
        'Attach 1–2 rejected alternatives, their real upside/downside, and 1 10x scale guardrail to every story in your 6-Story Matrix.',
        'Memorize a 400-word speech verbatim and repeat Paragraph 2 louder.',
        'Claim your chosen solution had zero downsides at any scale.',
        'Pivot quickly to a different story.',
      ],
      correctAnswer:
        'Attach 1–2 rejected alternatives, their real upside/downside, and 1 10x scale guardrail to every story in your 6-Story Matrix.',
      explanation:
        'Pre-mapping rejected alternatives and failure modes lets you survive 3 layers of unscripted follow-up probes effortlessly.',
      coreBridgeLessonId: 'u6-l2',
      coreBridgeLabel: 'Unit 6: Handling Tough Follow-Up Questions Calmly',
    },
    {
      itemKey: 'baseline-eg-car-06',
      lessonId: 'c1-l3',
      moduleCode: 'C1',
      errorGenomeId: 'eg_car_06_honorific_apology_overdeference',
      question:
        'You join a global engineering/NHS video panel. Which opening replaces EG-CAR-06 Over-Deference with warm peer parity?',
      options: [
        '"Hi Maya, great to meet you — thanks for making time today. I have been looking forward to learning about the team."',
        '"Good evening Respected Madam, sorry to bother your valuable schedule, I humbly beg your kindness."',
        '"Honorable Sirs, please forgive my English mistakes before I begin."',
        '"Dear Sir/Madam, thank you for blessing me with this opportunity."',
      ],
      correctAnswer:
        '"Hi Maya, great to meet you — thanks for making time today. I have been looking forward to learning about the team."',
      explanation:
        'Flat global teams reward warm, respectful peer parity and penalize hierarchical subservience or pre-apologies.',
      coreBridgeLessonId: 'u9-l5',
      coreBridgeLabel: 'Unit 9: Register Calibration — Peers vs. Seniors',
    },
    {
      itemKey: 'baseline-eg-car-07',
      lessonId: 'c6-l7',
      moduleCode: 'C6',
      errorGenomeId: 'eg_car_07_indirect_pushback_offer_folding',
      question:
        'A recruiter cites a tight Q2 budget after extending an initial offer. Which reply cures EG-CAR-07 Offer Folding?',
      options: [
        '"I appreciate base-band clarity — based on this architecture scope and $128k–$136k benchmarks, how close can we get to $132k, or bridge via sign-on/equity?"',
        '"Sorry for asking — whatever you think is fair I accept right now."',
        '"I understand budget is tight so don’t worry about salary at all."',
        '"Add $30k by tonight or I am hanging up."',
      ],
      correctAnswer:
        '"I appreciate base-band clarity — based on this architecture scope and $128k–$136k benchmarks, how close can we get to $132k, or bridge via sign-on/equity?"',
      explanation:
        'Collaborative market counter-anchoring plus non-base levers protects lifetime earnings while building rapport.',
      coreBridgeLessonId: 'u5-l5',
      coreBridgeLabel: 'Unit 5: Diplomatic Executive Counter-Proposals',
    },
    {
      itemKey: 'baseline-eg-car-08',
      lessonId: 'c2-l4',
      moduleCode: 'C2',
      errorGenomeId: 'eg_car_08_passive_accountability_evasion',
      question:
        'When asked about a real mistake you made, which opening eliminates EG-CAR-08 Passive Accountability Evasion?',
      options: [
        '"I missed a null-payload edge case in my schema migration; I rolled back in 12 minutes and added an automated contract test to prevent recurrence."',
        '"Mistakes were made during release week and a deadline got missed."',
        '"My biggest flaw is that I work too hard and care too much about perfection."',
        '"QA forgot to catch my bug so the rollout had issues."',
      ],
      correctAnswer:
        '"I missed a null-payload edge case in my schema migration; I rolled back in 12 minutes and added an automated contract test to prevent recurrence."',
      explanation:
        'Active ownership + fast mitigation + lasting system safeguard earns Earn-Trust and Duty-of-Candour top marks.',
      coreBridgeLessonId: 'u15-l2',
      coreBridgeLabel: 'Unit 15: Preventive Planning & Reflection',
    },
    {
      itemKey: 'baseline-eg-car-09',
      lessonId: 'c5-l1',
      moduleCode: 'C5',
      errorGenomeId: 'eg_car_09_unchunked_monotone_monologue',
      question:
        'When handed an ambiguous technical or strategy case, what prevents EG-CAR-09 Unchunked Monologue / Premature Solution Jumping?',
      options: [
        'Ask 2–3 high-leverage clarifying questions first, then signpost ("First... Second... The trade-off...") before pausing for Q&A.',
        'Speak non-stop for 90 seconds listing every cloud tool you know.',
        'Jump straight into coding without confirming latency or budget ceilings.',
        'Read raw log dumps aloud without a headline.',
      ],
      correctAnswer:
        'Ask 2–3 high-leverage clarifying questions first, then signpost ("First... Second... The trade-off...") before pausing for Q&A.',
      explanation:
        'Scope clarification + structural signposting makes complex reasoning effortless for interviewers and executives to score.',
      coreBridgeLessonId: 'u11-l5',
      coreBridgeLabel: 'Unit 11: Precise Clarifying Questions',
    },
    {
      itemKey: 'baseline-eg-car-10',
      lessonId: 'c3-l3',
      moduleCode: 'C3',
      errorGenomeId: 'eg_car_10_burst_freeze_rate_dysfluency',
      question:
        'Which spoken pacing strategy cures EG-CAR-10 Burst-and-Freeze Dysfluency and maximizes accent-neutral intelligibility?',
      options: [
        'Hold steady 125–155 WPM delivery with deliberate 0.5-second pauses before key metrics and trade-off pivots.',
        'Sprint above 180 WPM through memorized lines then pause 4 seconds silently.',
        'Imitate a fake foreign accent at high speed.',
        'Read a full word-for-word paragraph off your monitor.',
      ],
      correctAnswer:
        'Hold steady 125–155 WPM delivery with deliberate 0.5-second pauses before key metrics and trade-off pivots.',
      explanation:
        'Global panels score comprehensibility and steady cadence, never regional accent — 125–155 WPM is the acoustic sweet spot.',
      coreBridgeLessonId: 'u6-l2',
      coreBridgeLabel: 'Unit 6: Sustained Calm Spoken Delivery',
    },
    {
      itemKey: 'baseline-eg-car-11',
      lessonId: 'c3-l1',
      moduleCode: 'C3',
      errorGenomeId: 'eg_car_11_cold_camera_lead_burying',
      question:
        'On a HireVue 30s-prep -> 120s-hard-cutoff cold-camera screen, how do you defeat EG-CAR-11 Lead Burying & Cutoff Clipping?',
      options: [
        'Jot 3 S·A·R bullets in 30s, land your Answer-First thesis inside 15 seconds, and wrap your quantified Result cleanly at 90–105 seconds.',
        'Open with 25 seconds of polite greetings and ramble until the timer cuts off mid-sentence at 120s.',
        'Paste a 300-word script onto your screen and read it verbatim.',
        'Stop after 20 seconds without giving a Result.',
      ],
      correctAnswer:
        'Jot 3 S·A·R bullets in 30s, land your Answer-First thesis inside 15 seconds, and wrap your quantified Result cleanly at 90–105 seconds.',
      explanation:
        'Landing the lead inside 15s and stopping 15s ahead of hard cutoff maximizes async AVI retention and BARS concision.',
      coreBridgeLessonId: 'u7-l4',
      coreBridgeLabel: 'Unit 7: Concise High-Signal Summarizing',
    },
    {
      itemKey: 'baseline-eg-car-12',
      lessonId: 'c6-l1',
      moduleCode: 'C6',
      errorGenomeId: 'eg_car_12_non_bluf_standup_escalation',
      question:
        'How do you cure EG-CAR-12 Non-BLUF Standup Diary in a 75-second daily remote check-in?',
      options: [
        'Lead Sentence 1 with Status Colour (Green/Amber/Red) + active blocker, state what you already tested, and name 1 unblock owner + deadline under 75s.',
        'Recite chronologically every Jira ticket and Slack thread you opened yesterday morning for 110 seconds.',
        'Say "everything is fine" while hiding a Friday launch blocker silently.',
        'Drop 200 lines of raw error logs with no owner.',
      ],
      correctAnswer:
        'Lead Sentence 1 with Status Colour (Green/Amber/Red) + active blocker, state what you already tested, and name 1 unblock owner + deadline under 75s.',
      explanation:
        'Risk-first BLUF standups build instant senior trust across global distributed teams.',
      coreBridgeLessonId: 'u5-l4',
      coreBridgeLabel: 'Unit 5: Actionable Problem Summaries',
    },
  ];

/* ============================================================================
 * C8-M2..C8-M6 — 5 Live Multi-Round Arena Sets Across All 5 Career Tracks
 * Zero-Overlap Form A (c8-m2) & Form B (c8-m3) Full 45-Min Hiring Loops
 * ========================================================================== */

function requireColdCameraTrack(
  authored: Record<string, CareerAuthoredLessonEntry>,
  lessonId: string,
  track: CareerTrackId
): CareerColdCameraQuestionPacket {
  const studio = authored[lessonId]?.content.committeeStudio;
  if (!studio || studio.kind !== 'async_cold_camera_studio') {
    throw new Error(`Missing async_cold_camera_studio on ${lessonId}`);
  }
  return studio.tracks[track];
}

function requirePanelTrack(
  authored: Record<string, CareerAuthoredLessonEntry>,
  lessonId: string,
  track: CareerTrackId
): CareerPanelTrackCard {
  const studio = authored[lessonId]?.content.committeeStudio;
  if (!studio || studio.kind !== 'live_panel_probing_studio') {
    throw new Error(`Missing live_panel_probing_studio on ${lessonId}`);
  }
  return studio.tracks[track];
}

function requireTradeoffTrack(
  authored: Record<string, CareerAuthoredLessonEntry>,
  lessonId: string,
  track: CareerTrackId
): CareerTechnicalTradeoffTrackPacket {
  const studio = authored[lessonId]?.content.committeeStudio;
  if (!studio || studio.kind !== 'technical_tradeoff_studio') {
    throw new Error(`Missing technical_tradeoff_studio on ${lessonId}`);
  }
  return studio.tracks[track];
}

function requireWorkplaceTrack(
  authored: Record<string, CareerAuthoredLessonEntry>,
  lessonId: string,
  track: CareerTrackId
): CareerWorkplaceTrackPacket {
  const studio = authored[lessonId]?.content.committeeStudio;
  if (!studio || studio.kind !== 'workplace_authority_studio') {
    throw new Error(`Missing workplace_authority_studio on ${lessonId}`);
  }
  return studio.tracks[track];
}

export function buildCareerArenaLoopSets(
  authored: Record<string, CareerAuthoredLessonEntry>
): Record<string, CareerArenaSimulationLoopSet> {
  // Build distinct Zero-Overlap Form A & Form B 4-Round Hiring Loops across all 5 tracks
  const formATracks = {} as Record<CareerTrackId, CareerFullHiringLoopTrackPack>;
  const formBTracks = {} as Record<CareerTrackId, CareerFullHiringLoopTrackPack>;

  const FORM_A_LOOP_TITLES: Record<CareerTrackId, string> = {
    software_engineering:
      'Form A · Big Tech Senior Backend Bar-Raiser & Platform Reliability Loop',
    business_consulting:
      'Form A · MBB Strategy Pricing, Client Alignment & PEI Hiring Loop',
    healthcare_nhs:
      'Form A · UK NHS Acute Medicine Clinical Flow, Governance & Values Loop',
    global_remote_ops:
      'Form A · Global Distributed SaaS SLA, Handoffs & Escalation Loop',
    grad_fellowships:
      'Form A · Chevening / Fulbright Field Design, Impact & Policy Panel Loop',
  };

  const FORM_B_LOOP_TITLES: Record<CareerTrackId, string> = {
    software_engineering:
      'Form B · Staff Systems 10x Failure Modes, Candour & Offer Negotiation Loop',
    business_consulting:
      'Form B · Engagement Manager Unit-Economics Scale, Governance & Comp Loop',
    healthcare_nhs:
      'Form B · UK NHS Virtual-Ward Surge, Duty of Candour & Pay-Step Loop',
    global_remote_ops:
      'Form B · Global Operations Vendor Failover, Audit & Remote Comp Loop',
    grad_fellowships:
      'Form B · Graduate Policy Scale-Up, Ethics Governance & Funding Top-Up Loop',
  };

  for (const track of ALL_TRACKS) {
    // Form A draws strictly from { c3-l1, c4-l1, c5-l1, c6-l1 }
    formATracks[track] = {
      track,
      loopTitle: FORM_A_LOOP_TITLES[track],
      round1ColdCamera: {
        ...requireColdCameraTrack(authored, 'c3-l1', track),
        companyContextLabel: `Form A · Round 1 · ${requireColdCameraTrack(authored, 'c3-l1', track).companyContextLabel}`,
      },
      round2PanelProbing: {
        ...requirePanelTrack(authored, 'c4-l1', track),
        interviewerRoleTitle: `Form A · ${requirePanelTrack(authored, 'c4-l1', track).interviewerRoleTitle}`,
      },
      round3TechnicalTradeoff: {
        ...requireTradeoffTrack(authored, 'c5-l1', track),
        roleScenarioTitle: `Form A · ${requireTradeoffTrack(authored, 'c5-l1', track).roleScenarioTitle}`,
      },
      round4WorkplaceAuthority: {
        ...requireWorkplaceTrack(authored, 'c6-l1', track),
        workplaceContextTitle: `Form A · ${requireWorkplaceTrack(authored, 'c6-l1', track).workplaceContextTitle}`,
      },
    };

    // Form B draws strictly from { c3-l4, c4-l5, c5-l4, c6-l7 } — ZERO overlap with Form A!
    const rawFormBR1 = requireColdCameraTrack(authored, 'c3-l4', track);
    const formBR1Transcript =
      track === 'grad_fellowships'
        ? rawFormBR1.modelAnswerFirstTranscript.replace(
            'In 2024, my student coalition reduced',
            'First, in 2024 I led a student coalition, I designed low-cost test-strip protocols, and I built Urdu action cards that reduced'
          )
        : rawFormBR1.modelAnswerFirstTranscript;

    formBTracks[track] = {
      track,
      loopTitle: FORM_B_LOOP_TITLES[track],
      round1ColdCamera: {
        ...rawFormBR1,
        companyContextLabel: `Form B · Round 1 · ${rawFormBR1.companyContextLabel}`,
        modelAnswerFirstTranscript: formBR1Transcript,
      },
      round2PanelProbing: {
        ...requirePanelTrack(authored, 'c4-l5', track),
        interviewerRoleTitle: `Form B · ${requirePanelTrack(authored, 'c4-l5', track).interviewerRoleTitle}`,
      },
      round3TechnicalTradeoff: {
        ...requireTradeoffTrack(authored, 'c5-l4', track),
        roleScenarioTitle: `Form B · ${requireTradeoffTrack(authored, 'c5-l4', track).roleScenarioTitle}`,
      },
      round4WorkplaceAuthority: {
        ...requireWorkplaceTrack(authored, 'c6-l7', track),
        workplaceContextTitle: `Form B · ${requireWorkplaceTrack(authored, 'c6-l7', track).workplaceContextTitle}`,
      },
    };
  }

  const formABank: CareerFullHiringLoopFormBank = {
    formId: 'form_a',
    formLabel: 'Form A · Core Architecture, Behavioral Probing & BLUF Execution',
    tracks: formATracks,
  };
  const formBBank: CareerFullHiringLoopFormBank = {
    formId: 'form_b',
    formLabel: 'Form B · 10x Failure Modes, Candour Governance & Offer Counter-Anchor',
    tracks: formBTracks,
  };

  // c8-m4: 3 Consecutive HireVue Cold-Camera Questions per Track ({ c3-l2, c3-l3, c3-l5 })
  const coldCameraBlitzByTrack = {} as Record<
    CareerTrackId,
    [
      CareerColdCameraQuestionPacket,
      CareerColdCameraQuestionPacket,
      CareerColdCameraQuestionPacket,
    ]
  >;
  for (const track of ALL_TRACKS) {
    const q3Raw = requireColdCameraTrack(authored, 'c3-l5', track);
    const q3 =
      track === 'global_remote_ops'
        ? {
            ...q3Raw,
            modelAnswerFirstTranscript: q3Raw.modelAnswerFirstTranscript
              .replace(
                'Based on the multi-region operations scope',
                'First, based on the multi-region operations scope'
              )
              .replace(
                'On timezone overlap,',
                'Second, on timezone overlap,'
              ),
          }
        : q3Raw;

    coldCameraBlitzByTrack[track] = [
      requireColdCameraTrack(authored, 'c3-l2', track),
      requireColdCameraTrack(authored, 'c3-l3', track),
      q3,
    ];
  }

  // c8-m5: McKinsey PEI / Bar-Raiser Single-Story Deep Grill ({ c4-l3 })
  const peiGrillByTrack = {} as Record<CareerTrackId, CareerPanelTrackCard>;
  for (const track of ALL_TRACKS) {
    peiGrillByTrack[track] = requirePanelTrack(authored, 'c4-l3', track);
  }

  // c8-m6: Workplace Escalation & Scope/Offer Gauntlet ({ c6-l3, c6-l4 })
  const workplaceGauntletByTrack = {} as Record<
    CareerTrackId,
    {
      roundAStandupOrEscalation: CareerWorkplaceTrackPacket;
      roundBPushbackOrOffer: CareerWorkplaceTrackPacket;
    }
  >;
  for (const track of ALL_TRACKS) {
    workplaceGauntletByTrack[track] = {
      roundAStandupOrEscalation: requireWorkplaceTrack(authored, 'c6-l3', track),
      roundBPushbackOrOffer: requireWorkplaceTrack(authored, 'c6-l4', track),
    };
  }

  return {
    'c8-m2': {
      slotId: 'c8-m2',
      mode: 'full_loop_form_a',
      headline: 'Full 45-Minute Hiring Loop Simulation — Form A',
      instructions:
        'Complete all 4 hiring rounds across your selected career track: Round 1 Cold-Camera Screen, Round 2 Live 3-Layer Skeptical Panel Probing, Round 3 Scope-Clarifier & Trade-Off Defense, and Round 4 Workplace Authority — then generate your printable Hiring-Committee Debrief & Early-vs-Late Stamina report.',
      totalMinutes: 45,
      defaultLoopForm: 'form_a',
      loopForms: {
        form_a: formABank,
        form_b: formBBank,
      },
    },
    'c8-m3': {
      slotId: 'c8-m3',
      mode: 'full_loop_form_b',
      headline: 'Full 45-Minute Hiring Loop Simulation — Form B (Zero-Overlap Retake)',
      instructions:
        'Sit a completely distinct second 45-minute hiring loop bank (zero shared questions or cases with Form A) testing Cold-Camera fit, Duty of Candour / Failure Probing, 10x Scale Bottlenecks, and Salary Offer Counter-Anchoring under real stamina pressure.',
      totalMinutes: 45,
      defaultLoopForm: 'form_b',
      loopForms: {
        form_a: formABank,
        form_b: formBBank,
      },
    },
    'c8-m4': {
      slotId: 'c8-m4',
      mode: 'async_cold_camera_blitz',
      headline: 'HireVue 30s -> 90s Cold-Camera AVI Blitz (3 Consecutive Questions)',
      instructions:
        'Execute 3 back-to-back one-way async video screens under strict 30-second 3-bullet scratchpad prep and 90-second Answer-First delivery — verified for 15s lead discipline and 125–155 WPM intelligibility.',
      totalMinutes: 12,
      coldCameraBlitzByTrack,
    },
    'c8-m5': {
      slotId: 'c8-m5',
      mode: 'pei_single_story_grill',
      headline: 'McKinsey PEI / Bar-Raiser Single-Story Deep Grill (15m)',
      instructions:
        'Defend ONE high-stakes personal story across escalating live interviewer probes (via AI Panelist or 2-Up Peer Panel Co-Op) until all 4 committee evidence slots saturate cleanly.',
      totalMinutes: 15,
      peiGrillByTrack,
    },
    'c8-m6': {
      slotId: 'c8-m6',
      mode: 'workplace_offer_gauntlet',
      headline: 'Workplace Escalation, Scope Pushback & Salary Offer Gauntlet (20m)',
      instructions:
        'Complete back-to-back First-90-Days authority rounds: Round A Edmondson Early Risk Escalation followed by Round B Mid-Sprint Scope Pushback & Boundary Hold without apologizing or folding.',
      totalMinutes: 20,
      workplaceGauntletByTrack,
    },
  };
}
