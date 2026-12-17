import type { IeltsErrorGenomeFamilyId } from '../../types/ielts.ts';

/**
 * Pure, zero-corpus, client-safe IELTS Error-Genome Spaced Recall scheduler
 * implementing the official [1, 3, 7, 14]-day active-retrieval progression,
 * canonical 12-family Error-Genome normalization, and deterministic retry
 * option permutation.
 * Zero server or corpus imports.
 */

export const SPACED_RECALL_INTERVALS_DAYS = [1, 3, 7, 14] as const;

export const IELTS_ERROR_GENOME_FAMILY_IDS = [
  'eg_qualifier_scope_overreach',
  'eg_absence_vs_contradiction',
  'eg_pre_correction_pivot_bait',
  'eg_spatial_map_process_drift',
  'eg_word_cap_orthography',
  'eg_macro_overview_prompt_omission',
  'eg_mechanical_linker_reference',
  'eg_memorized_cliche_register',
  'eg_contrastive_valency_conjunction',
  'eg_aspect_article_clause_monotony',
  'eg_syllable_prosody_hesitation',
  'eg_pacing_weight_misallocation',
] as const satisfies readonly IeltsErrorGenomeFamilyId[];

export interface IeltsErrorGenomeFamilyMeta {
  code: string;
  title: string;
  focusSummary: string;
}

export const IELTS_ERROR_GENOME_FAMILY_LABELS: Readonly<
  Record<IeltsErrorGenomeFamilyId, IeltsErrorGenomeFamilyMeta>
> = {
  eg_qualifier_scope_overreach: {
    code: 'EG-01',
    title: 'Qualifier & Scope Overreach',
    focusSummary:
      'Absolute quantifiers, modal overclaims & half-true tails',
  },
  eg_absence_vs_contradiction: {
    code: 'EG-02',
    title: 'Absence vs. Contradiction Split',
    focusSummary:
      'Distinguishing NOT GIVEN / NO from explicit FALSE refutation & proof attribution',
  },
  eg_pre_correction_pivot_bait: {
    code: 'EG-03',
    title: 'Pre-Correction & Pivot Bait',
    focusSummary:
      'Waiting out mid-turn speaker self-corrections, concessions & lexical echoes',
  },
  eg_spatial_map_process_drift: {
    code: 'EG-04',
    title: 'Spatial, Map & Process Drift',
    focusSummary:
      'North-Up compass anchors, former-room traps & sequential diagram flows',
  },
  eg_word_cap_orthography: {
    code: 'EG-05',
    title: 'Word-Cap, Number & Spelling Precision',
    focusSummary:
      'Strict word/hyphen caps, grammatical slot prediction, plural -s & high-mortality spelling',
  },
  eg_macro_overview_prompt_omission: {
    code: 'EG-06',
    title: 'Macro-Overview & Prompt Coverage',
    focusSummary:
      'Task 1 macro-trend synthesis, visual comparisons & complete dual-part Task 2 coverage',
  },
  eg_mechanical_linker_reference: {
    code: 'EG-07',
    title: 'Mechanical Linkers & Cohesion',
    focusSummary:
      'Replacing formulaic sentence starters with referential ties & nominalization',
  },
  eg_memorized_cliche_register: {
    code: 'EG-08',
    title: 'Memorized Cliche & Register Calibration',
    focusSummary:
      'Eliminating canned essay idioms, prompt copying & GT letter tone mismatches',
  },
  eg_contrastive_valency_conjunction: {
    code: 'EG-09',
    title: 'Contrastive Valency & Conjunction Control',
    focusSummary:
      'Eliminating paired double conjunctions & redundant verb-preposition calques',
  },
  eg_aspect_article_clause_monotony: {
    code: 'EG-10',
    title: 'Aspect, Determiner & Clause Range',
    focusSummary:
      'Stative verb control, durational aspect, countable articles & subordinate variety',
  },
  eg_syllable_prosody_hesitation: {
    code: 'EG-11',
    title: 'Thought-Group Prosody & Continuity',
    focusSummary:
      'Stress-timed chunking, nuclear stress, 3-sentence expansion & avoiding mid-clause stalls',
  },
  eg_pacing_weight_misallocation: {
    code: 'EG-12',
    title: 'Exam Pacing, Rounding & Weighting',
    focusSummary:
      'Task 2 double weight, .25/.75 rounding, zero Reading transfer time & stamina triage',
  },
};

const CANONICAL_FAMILY_SET = new Set<string>(IELTS_ERROR_GENOME_FAMILY_IDS);

const LEGACY_ERROR_GENOME_TAG_MAP: Readonly<
  Record<string, IeltsErrorGenomeFamilyId>
> = {
  // M1
  band_rounding_math: 'eg_pacing_weight_misallocation',
  task2_double_weight: 'eg_pacing_weight_misallocation',
  reading_zero_transfer_clock: 'eg_pacing_weight_misallocation',
  mechanical_linkers_cc: 'eg_mechanical_linker_reference',
  thesaurus_collocation_mismatch: 'eg_memorized_cliche_register',
  underdeveloped_tr_claim: 'eg_macro_overview_prompt_omission',
  reading_progressive_pacing: 'eg_pacing_weight_misallocation',
  gt_vs_academic_raw_curve: 'eg_pacing_weight_misallocation',
  listening_preview_triage: 'eg_pacing_weight_misallocation',
  weakest_criterion_roi_triage: 'eg_pacing_weight_misallocation',
  receptive_vs_productive_gap: 'eg_pacing_weight_misallocation',
  spaced_recall_error_loop: 'eg_pacing_weight_misallocation',

  // M2
  tfng_false_vs_not_given: 'eg_absence_vs_contradiction',
  short_answer_word_limit: 'eg_word_cap_orthography',
  reading_proof_span_grounding: 'eg_absence_vs_contradiction',
  ynng_attribution_confusion: 'eg_absence_vs_contradiction',
  mcq_lexical_echo_distractor: 'eg_pre_correction_pivot_bait',
  concessive_pivot_tracking: 'eg_pre_correction_pivot_bait',
  headings_single_detail_trap: 'eg_macro_overview_prompt_omission',
  paragraph_info_abstract_nouns: 'eg_macro_overview_prompt_omission',
  mid_paragraph_contrast_pivot: 'eg_pre_correction_pivot_bait',
  matching_features_multi_mention: 'eg_macro_overview_prompt_omission',
  sentence_endings_two_key_filter: 'eg_macro_overview_prompt_omission',
  attribution_ownership_check: 'eg_absence_vs_contradiction',
  summary_boundary_word_duplication: 'eg_word_cap_orthography',
  word_box_synonym_polarity: 'eg_word_cap_orthography',
  grammatical_slot_prediction: 'eg_word_cap_orthography',
  diagram_direction_swap: 'eg_spatial_map_process_drift',
  hyphenated_word_count_rule: 'eg_word_cap_orthography',
  plural_agreement_diagram_note: 'eg_word_cap_orthography',
  multi_select_half_true_tail: 'eg_qualifier_scope_overreach',
  extreme_qualifier_contradiction: 'eg_qualifier_scope_overreach',
  prompt_scope_bracket_slip: 'eg_qualifier_scope_overreach',
  gt_section1_exception_clause: 'eg_macro_overview_prompt_omission',
  gt_multi_notice_indexing: 'eg_macro_overview_prompt_omission',
  gt_short_answer_word_cap: 'eg_word_cap_orthography',
  gt_section2_approver_role_swap: 'eg_macro_overview_prompt_omission',
  gt_policy_verbatim_extraction: 'eg_word_cap_orthography',
  gt_eligibility_and_clawback_clause: 'eg_macro_overview_prompt_omission',

  // M3
  task1_missing_overview_cap: 'eg_macro_overview_prompt_omission',
  task1_no_outside_speculation: 'eg_macro_overview_prompt_omission',
  task1_comparative_grouping: 'eg_macro_overview_prompt_omission',
  task1_clockwise_pie_listing: 'eg_macro_overview_prompt_omission',
  task1_imprecise_fraction_lexis: 'eg_memorized_cliche_register',
  task1_dual_visual_omission: 'eg_macro_overview_prompt_omission',
  task1_disconnected_mixed_charts: 'eg_macro_overview_prompt_omission',
  task1_causal_overreach_speculation: 'eg_macro_overview_prompt_omission',
  task1_mixed_unit_confusion: 'eg_macro_overview_prompt_omission',
  task1_missing_process_overview: 'eg_spatial_map_process_drift',
  task1_active_worker_overuse: 'eg_aspect_article_clause_monotony',
  task1_mechanical_process_linkers: 'eg_mechanical_linker_reference',
  task1_vague_spatial_directions: 'eg_spatial_map_process_drift',
  task1_map_tense_mismatch: 'eg_aspect_article_clause_monotony',
  task1_omitted_preserved_landmark: 'eg_macro_overview_prompt_omission',
  task1_gt_formal_contraction_slip: 'eg_memorized_cliche_register',
  task1_gt_salutation_signoff_mismatch: 'eg_memorized_cliche_register',
  task1_gt_underdeveloped_bullet: 'eg_macro_overview_prompt_omission',
  task1_gt_register_mismatch: 'eg_memorized_cliche_register',
  task1_gt_stiff_legalese_trap: 'eg_memorized_cliche_register',
  task1_gt_indirect_question_polish: 'eg_memorized_cliche_register',

  // M4
  task2_copied_prompt_discount: 'eg_memorized_cliche_register',
  task2_hollow_thesis_ceiling: 'eg_macro_overview_prompt_omission',
  task2_mechanical_linker_overuse: 'eg_mechanical_linker_reference',
  task2_absolutist_overgeneralization: 'eg_qualifier_scope_overreach',
  task2_mid_essay_stance_flip: 'eg_macro_overview_prompt_omission',
  task2_unrebutted_concession: 'eg_macro_overview_prompt_omission',
  task2_delayed_opinion_conclusion: 'eg_macro_overview_prompt_omission',
  task2_strawman_opposing_view: 'eg_macro_overview_prompt_omission',
  task2_unattributed_voice_clash: 'eg_absence_vs_contradiction',
  task2_undeveloped_cause_list: 'eg_macro_overview_prompt_omission',
  task2_vague_awareness_solution: 'eg_macro_overview_prompt_omission',
  task2_mismatched_cause_remedy: 'eg_macro_overview_prompt_omission',
  task2_unweighed_pros_cons_list: 'eg_macro_overview_prompt_omission',
  task2_missing_outweigh_criterion: 'eg_macro_overview_prompt_omission',
  task2_fence_sitting_conclusion: 'eg_macro_overview_prompt_omission',
  task2_uneven_dual_prompt_coverage: 'eg_macro_overview_prompt_omission',
  task2_incomplete_dual_thesis: 'eg_macro_overview_prompt_omission',
  task2_disconnected_two_part_body: 'eg_macro_overview_prompt_omission',
  task2_ambiguous_bare_pronoun: 'eg_mechanical_linker_reference',
  task2_wordy_unnominalized_clause: 'eg_mechanical_linker_reference',
  task2_comma_splice_leak: 'eg_contrastive_valency_conjunction',
  task2_subject_verb_agreement_slip: 'eg_aspect_article_clause_monotony',
  task2_flat_syntactic_range: 'eg_aspect_article_clause_monotony',

  // M5
  listening_early_commit_distractor: 'eg_pre_correction_pivot_bait',
  listening_hyphen_word_limit: 'eg_word_cap_orthography',
  listening_high_mortality_spelling: 'eg_word_cap_orthography',
  listening_map_former_location_trap: 'eg_spatial_map_process_drift',
  listening_compass_orientation_slip: 'eg_spatial_map_process_drift',
  listening_domino_cursor_loss: 'eg_spatial_map_process_drift',
  listening_sec3_polite_cushion_trap: 'eg_pre_correction_pivot_bait',
  listening_sec3_surface_word_bias: 'eg_pre_correction_pivot_bait',
  listening_sec3_early_proposal_commit: 'eg_pre_correction_pivot_bait',
  listening_sec3_pilot_bait_commit: 'eg_pre_correction_pivot_bait',
  listening_scientific_spelling_drop: 'eg_word_cap_orthography',
  listening_table_row_anchor_drift: 'eg_spatial_map_process_drift',
  listening_sec4_verbatim_stem_wait: 'eg_pre_correction_pivot_bait',
  listening_sec4_signpost_miss: 'eg_pre_correction_pivot_bait',
  listening_sec4_plural_s_drop: 'eg_word_cap_orthography',
  listening_plural_s_transfer_loss: 'eg_word_cap_orthography',
  listening_stamina_drop_and_snap: 'eg_pacing_weight_misallocation',

  // M6
  speaking_part1_clipped_reply: 'eg_syllable_prosody_hesitation',
  speaking_memorized_cliche_ceiling: 'eg_memorized_cliche_register',
  speaking_thought_group_chunking: 'eg_syllable_prosody_hesitation',
  speaking_part2_under_run_stall: 'eg_syllable_prosody_hesitation',
  speaking_part2_over_scripted_notes: 'eg_memorized_cliche_register',
  speaking_single_tense_narration: 'eg_aspect_article_clause_monotony',
  speaking_generic_intensifier_overuse: 'eg_memorized_cliche_register',
  speaking_language_search_dead_air: 'eg_syllable_prosody_hesitation',
  speaking_circumlocution_gap: 'eg_syllable_prosody_hesitation',
  speaking_part3_personal_anecdote_trap: 'eg_macro_overview_prompt_omission',
  speaking_part3_unhedged_absolute: 'eg_qualifier_scope_overreach',
  speaking_missing_causal_mechanism: 'eg_macro_overview_prompt_omission',
  speaking_pushback_collapse: 'eg_macro_overview_prompt_omission',
  speaking_stock_filler_repetition: 'eg_mechanical_linker_reference',
  speaking_unhedged_future_will: 'eg_qualifier_scope_overreach',
  speaking_flat_syllable_monotone: 'eg_syllable_prosody_hesitation',
  speaking_part3_stamina_drop: 'eg_syllable_prosody_hesitation',
  speaking_missing_nuclear_stress: 'eg_syllable_prosody_hesitation',
};

/**
 * Normalizes any canonical or legacy Error-Genome tag into one of the 12
 * canonical cross-paper IeltsErrorGenomeFamilyId buckets with zero DB migration.
 */
export function normalizeIeltsErrorGenomeFamily(
  rawTag: string
): IeltsErrorGenomeFamilyId {
  const normalized = rawTag.trim().toLowerCase();
  if (CANONICAL_FAMILY_SET.has(normalized)) {
    return normalized as IeltsErrorGenomeFamilyId;
  }

  const mapped = LEGACY_ERROR_GENOME_TAG_MAP[normalized];
  if (mapped) {
    return mapped;
  }

  if (
    /(tfng|ynng|not_given|attribution|proof_span|unattributed)/.test(normalized)
  ) {
    return 'eg_absence_vs_contradiction';
  }
  if (
    /(qualifier|absolutist|unhedged|half_true|scope_bracket)/.test(normalized)
  ) {
    return 'eg_qualifier_scope_overreach';
  }
  if (
    /(early_commit|early_proposal|pilot_bait|polite_cushion|pivot|lexical_echo|surface_word|signpost|verbatim_stem)/.test(
      normalized
    )
  ) {
    return 'eg_pre_correction_pivot_bait';
  }
  if (
    /(compass|map_|diagram_direction|process_|spatial|table_row_anchor|domino_cursor)/.test(
      normalized
    )
  ) {
    return 'eg_spatial_map_process_drift';
  }
  if (
    /(word_limit|word_cap|hyphen|spelling|plural|slot_prediction|word_duplication|synonym_polarity|verbatim_extraction)/.test(
      normalized
    )
  ) {
    return 'eg_word_cap_orthography';
  }
  if (
    /(overview|dual_visual|mixed_charts|mixed_unit|comparative_grouping|pie_listing|preserved_landmark|underdeveloped_bullet|underdeveloped_tr|hollow_thesis|undeveloped_cause|vague_awareness|mismatched_cause|unweighed_pros|outweigh|fence_sitting|dual_prompt|dual_thesis|two_part|delayed_opinion|strawman|stance_flip|unrebutted|single_detail_trap|abstract_nouns|multi_mention|two_key_filter|exception_clause|multi_notice|approver_role|clawback|outside_speculation|causal_overreach|personal_anecdote|causal_mechanism|pushback_collapse)/.test(
      normalized
    )
  ) {
    return 'eg_macro_overview_prompt_omission';
  }
  if (
    /(mechanical_linker|mechanical_process|bare_pronoun|unnominalized|filler_repetition)/.test(
      normalized
    )
  ) {
    return 'eg_mechanical_linker_reference';
  }
  if (
    /(cliche|copied_prompt|contraction_slip|salutation_signoff|register_mismatch|stiff_legalese|indirect_question|thesaurus_collocation|fraction_lexis|intensifier_overuse|over_scripted)/.test(
      normalized
    )
  ) {
    return 'eg_memorized_cliche_register';
  }
  if (/(comma_splice|valency|double_conjunction)/.test(normalized)) {
    return 'eg_contrastive_valency_conjunction';
  }
  if (
    /(agreement_slip|syntactic_range|active_worker|map_tense|single_tense|stative)/.test(
      normalized
    )
  ) {
    return 'eg_aspect_article_clause_monotony';
  }
  if (
    /(clipped_reply|thought_group|under_run|dead_air|circumlocution|syllable_monotone|nuclear_stress|part3_stamina)/.test(
      normalized
    )
  ) {
    return 'eg_syllable_prosody_hesitation';
  }

  return 'eg_pacing_weight_misallocation';
}

/**
 * Formats a canonical or legacy Error-Genome tag into a concise display label
 * like "EG-02 · Absence vs. Contradiction Split".
 */
export function formatIeltsErrorGenomeFamilyLabel(rawTag: string): string {
  const familyId = normalizeIeltsErrorGenomeFamily(rawTag);
  const meta = IELTS_ERROR_GENOME_FAMILY_LABELS[familyId];
  return `${meta.code} · ${meta.title}`;
}

/**
 * Pure 32-bit FNV-1a + Mulberry32 deterministic Fisher-Yates option shuffle.
 * Safe for SSR/hydration and repeatable across retry cycles.
 */
export function permuteRecallOptionsDeterministic(
  options: readonly string[],
  seedKey: string
): string[] {
  if (options.length <= 1) {
    return [...options];
  }

  // 32-bit FNV-1a seed hash
  let hash = 0x811c9dc5;
  for (let i = 0; i < seedKey.length; i += 1) {
    hash ^= seedKey.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  let state = hash >>> 0;

  const nextUint32 = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };

  const result = [...options];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = nextUint32() % (i + 1);
    const tmp = result[i]!;
    result[i] = result[j]!;
    result[j] = tmp;
  }
  return result;
}

export type SpacedRecallIntervalIndex = 0 | 1 | 2 | 3;
export type SpacedRecallIntervalDays =
  (typeof SPACED_RECALL_INTERVALS_DAYS)[number];

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface NextRecallScheduleResult {
  nextIntervalIndex: SpacedRecallIntervalIndex;
  nextIntervalDays: SpacedRecallIntervalDays;
  mastered: boolean;
  nextDueAt: string;
  lastReviewedAt: string;
  transitionLabel: string;
}

export function clampRecallIntervalIndex(
  rawIndex: number
): SpacedRecallIntervalIndex {
  if (!Number.isFinite(rawIndex)) return 0;
  const floored = Math.floor(rawIndex);
  if (floored <= 0) return 0;
  if (floored >= 3) return 3;
  return floored as SpacedRecallIntervalIndex;
}

/**
 * Advances a recall card up the [1d -> 3d -> 7d -> 14d -> Mastered] ladder on
 * correct closed-book retrieval, or resets it cleanly to Day 1 Active Repair
 * on a miss.
 */
export function computeNextRecallSchedule(params: {
  currentIntervalIndex: number;
  wasCorrect: boolean;
  nowMs?: number;
}): NextRecallScheduleResult {
  const safeIndex = clampRecallIntervalIndex(params.currentIntervalIndex);
  const now =
    typeof params.nowMs === 'number' && Number.isFinite(params.nowMs)
      ? params.nowMs
      : Date.now();
  const lastReviewedAt = new Date(now).toISOString();

  if (params.wasCorrect) {
    if (safeIndex >= 3) {
      return {
        nextIntervalIndex: 3,
        nextIntervalDays: 14,
        mastered: true,
        nextDueAt: new Date(now + 14 * MS_PER_DAY).toISOString(),
        lastReviewedAt,
        transitionLabel: 'Day 14 Verified → Permanently Mastered ✓',
      };
    }

    const nextIntervalIndex = (safeIndex + 1) as SpacedRecallIntervalIndex;
    const nextIntervalDays = SPACED_RECALL_INTERVALS_DAYS[nextIntervalIndex];
    return {
      nextIntervalIndex,
      nextIntervalDays,
      mastered: false,
      nextDueAt: new Date(now + nextIntervalDays * MS_PER_DAY).toISOString(),
      lastReviewedAt,
      transitionLabel: `Promoted to Day ${nextIntervalDays} Interval ✓`,
    };
  }

  return {
    nextIntervalIndex: 0,
    nextIntervalDays: 1,
    mastered: false,
    nextDueAt: new Date(now + MS_PER_DAY).toISOString(),
    lastReviewedAt,
    transitionLabel: 'Reset to Day 1 Active Repair',
  };
}

export interface PartitionedIeltsRecallQueue<T> {
  dueNow: T[];
  upcoming: T[];
  mastered: T[];
  activeByErrorTag: Record<string, number>;
}

/**
 * Splits a student's Error-Genome recall items into due-now, upcoming
 * scheduled, and permanently mastered buckets, sorted earliest-due first.
 */
export function partitionIeltsRecallQueue<
  T extends { nextDueAt: string; mastered: boolean; errorGenomeTag: string },
>(items: readonly T[], nowMs?: number): PartitionedIeltsRecallQueue<T> {
  const now =
    typeof nowMs === 'number' && Number.isFinite(nowMs) ? nowMs : Date.now();

  const dueNow: T[] = [];
  const upcoming: T[] = [];
  const mastered: T[] = [];
  const activeByErrorTag: Record<string, number> = {};

  for (const item of items) {
    if (item.mastered) {
      mastered.push(item);
      continue;
    }

    activeByErrorTag[item.errorGenomeTag] =
      (activeByErrorTag[item.errorGenomeTag] ?? 0) + 1;

    const dueTs = Date.parse(item.nextDueAt);
    if (!Number.isFinite(dueTs) || dueTs <= now) {
      dueNow.push(item);
    } else {
      upcoming.push(item);
    }
  }

  const sortByDueAsc = (a: T, b: T) => {
    const tsA = Date.parse(a.nextDueAt);
    const tsB = Date.parse(b.nextDueAt);
    const safeA = Number.isFinite(tsA) ? tsA : 0;
    const safeB = Number.isFinite(tsB) ? tsB : 0;
    return safeA - safeB;
  };

  dueNow.sort(sortByDueAsc);
  upcoming.sort(sortByDueAsc);

  return {
    dueNow,
    upcoming,
    mastered,
    activeByErrorTag,
  };
}
