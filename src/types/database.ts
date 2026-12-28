export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ProficiencyStageDb =
  | 'foundation'
  | 'developing'
  | 'intermediate'
  | 'advanced';

export type MicModeDb = 'click' | 'hold';

export type LessonTypeDb = 'standard' | 'roleplay' | 'checkpoint';

export type SpeakingSpeakerDb = 'ai' | 'student';

export type WritingSourceTypeDb = 'lesson' | 'extra_hub';

export type UserRoleDb =
  | 'student'
  | 'teacher'
  | 'coordinator'
  | 'mualim_staff'
  | 'super_admin';

export type TenantKindDb = 'school' | 'independent_pool' | 'mualim_hq';

export type IndependentSubscriptionStatusDb =
  | 'trialing'
  | 'active'
  | 'expired'
  | 'cancelled';

export type PlacedStageDb = 'foundation' | 'developing' | 'intermediate';

export type IeltsTrackDb = 'academic' | 'general_training';

export type IeltsMockTrackDb = 'academic' | 'general_training' | 'both';

export type IeltsSkillModuleDb = 'm1' | 'm2' | 'm3' | 'm4' | 'm5' | 'm6';

export type IeltsMockModeDb =
  | 'spaced_recall_vault'
  | 'full_mock_academic'
  | 'full_mock_general_training'
  | 'one_skill_retake';

export type IeltsMockStatusDb = 'in_progress' | 'completed';

export type OetProfessionDb =
  | 'medicine'
  | 'nursing'
  | 'pharmacy'
  | 'dentistry'
  | 'physiotherapy';

export type OetProfessionTrackDb = 'shared' | OetProfessionDb;

export type OetRegulatorDb =
  | 'uk_gmc'
  | 'australia_ahpra'
  | 'uk_nmc'
  | 'us_ecfmg'
  | 'ireland_imc'
  | 'ireland_nmbi'
  | 'nz_mcnz'
  | 'uk_hcpc'
  | 'uk_gphc'
  | 'uk_gdc';

export type OetSkillModuleDb = 'o1' | 'o2' | 'o3' | 'o4' | 'o5' | 'o6';

export type OetMockModeDb =
  | 'spaced_recall_vault'
  | 'full_mock_medicine'
  | 'full_mock_nursing'
  | 'reading_part_a_blitz'
  | 'case_note_triage_gauntlet'
  | 'dual_card_osce';

export type OetMockStatusDb = 'in_progress' | 'completed';

export type CareerTrackDb =
  | 'software_engineering'
  | 'business_consulting'
  | 'healthcare_nhs'
  | 'global_remote_ops'
  | 'grad_fellowships';

export type CareerTrackOrSharedDb = 'shared' | CareerTrackDb;

export type CareerEmployerBarDb =
  | 'big_tech_bar_raiser'
  | 'mckinsey_pei_consulting'
  | 'uk_nhs_values_panel'
  | 'global_remote_async_avi'
  | 'scholarship_fellowship_panel';

export type CareerExperienceTierDb =
  | 'fresh_grad'
  | 'early_career'
  | 'senior_lead';

export type CareerSkillModuleDb = 'c1' | 'c2' | 'c3' | 'c4' | 'c5' | 'c6';

export type CareerStoryArchetypeDb =
  | 'ownership_delivery'
  | 'hard_tradeoff'
  | 'stakeholder_conflict'
  | 'honest_failure'
  | 'ambiguity_pivot'
  | 'leadership_without_authority';

export type CareerMockModeDb =
  | 'spaced_recall_vault'
  | 'full_loop_form_a'
  | 'full_loop_form_b'
  | 'async_cold_camera_blitz'
  | 'pei_single_story_grill'
  | 'workplace_offer_gauntlet';

export type CareerMockStatusDb = 'in_progress' | 'completed';

export type PartnerRoomStatusDb = 'waiting' | 'active' | 'completed' | 'closed';

export type OlevelTrackDb =
  | 'cambridge_1123'
  | 'igcse_0500'
  | 'igcse_0510'
  | 'pak_fbise_bise';

export type OlevelTrackOrSharedDb = 'shared' | OlevelTrackDb;

export type OlevelTargetGradeDb = 'A_star' | 'A' | 'B' | 'A1_board_90';

export type OlevelExamSeriesDb = 'may_june' | 'oct_nov' | 'annual_board';

export type OlevelSkillModuleDb = 'ob1' | 'ob2' | 'ob3' | 'ob4' | 'ob5' | 'ob6';

export type OlevelMockModeDb =
  | 'spaced_recall_vault'
  | 'paper1_reading_summary_form_a'
  | 'paper2_directed_composition_form_a'
  | 'full_1123_double_paper_form_b'
  | 'fbise_bise_slo_model_paper'
  | 'igcse_oral_endorsement_viva';

export type CommercialPlanTierDb =
  | 'pilot_all_access'
  | 'school_olevel_core'
  | 'medical_college_oet'
  | 'university_career_ielts'
  | 'enterprise_all_pillars'
  | 'direct_b2c_pool';

export type LicenseStatusDb =
  | 'active'
  | 'grace_period'
  | 'expired'
  | 'suspended';

export type VoucherBundleIdDb =
  | 'olevel_board_pass'
  | 'ielts_band8_pass'
  | 'oet_clinical_pass'
  | 'career_exec_pass'
  | 'all_access_pass';

export type VoucherStatusDb = 'active' | 'exhausted' | 'revoked';

export type EntitlementSourceTypeDb =
  | 'voucher'
  | 'scholarship'
  | 'institutional_addon';

export interface Database {
  public: {
    Tables: {
      schools: {
        Row: {
          id: string;
          code: string;
          name: string;
          city: string;
          shared_lab_timeout_sec: number;
          tenant_kind?: TenantKindDb;
          is_active?: boolean;
          lab_setup_pin_sha256?: string | null;
          lab_setup_pin_hint?: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          name: string;
          city?: string;
          shared_lab_timeout_sec?: number;
          tenant_kind?: TenantKindDb;
          is_active?: boolean;
          lab_setup_pin_sha256?: string | null;
          lab_setup_pin_hint?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          code?: string;
          name?: string;
          city?: string;
          shared_lab_timeout_sec?: number;
          tenant_kind?: TenantKindDb;
          is_active?: boolean;
          lab_setup_pin_sha256?: string | null;
          lab_setup_pin_hint?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          school_id: string;
          role?: UserRoleDb;
          full_name: string;
          cohort_label: string;
          current_stage: ProficiencyStageDb;
          placed_stage?: PlacedStageDb | null;
          placement_completed_at?: string | null;
          fluency_xp: number;
          streak_days: number;
          last_active_date_pkt?: string | null;
          daily_speaking_goal_min: number;
          urdu_support: boolean;
          mic_mode: MicModeDb;
          space_shortcut: boolean;
          updated_at: string;
        };
        Insert: {
          id: string;
          school_id: string;
          role?: UserRoleDb;
          full_name: string;
          cohort_label?: string;
          current_stage?: ProficiencyStageDb;
          placed_stage?: PlacedStageDb | null;
          placement_completed_at?: string | null;
          fluency_xp?: number;
          streak_days?: number;
          last_active_date_pkt?: string | null;
          daily_speaking_goal_min?: number;
          urdu_support?: boolean;
          mic_mode?: MicModeDb;
          space_shortcut?: boolean;
          updated_at?: string;
        };
        Update: {
          id?: string;
          school_id?: string;
          role?: UserRoleDb;
          full_name?: string;
          cohort_label?: string;
          current_stage?: ProficiencyStageDb;
          placed_stage?: PlacedStageDb | null;
          placement_completed_at?: string | null;
          fluency_xp?: number;
          streak_days?: number;
          last_active_date_pkt?: string | null;
          daily_speaking_goal_min?: number;
          urdu_support?: boolean;
          mic_mode?: MicModeDb;
          space_shortcut?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'profiles_school_id_fkey';
            columns: ['school_id'];
            referencedRelation: 'schools';
            referencedColumns: ['id'];
          },
        ];
      };
      units: {
        Row: {
          id: string;
          order_index: number;
          stage: ProficiencyStageDb;
          title: string;
          focus_skills: string;
          summary: string;
          why_it_matters: string;
          speaking_target_min: number;
          objectives: Json;
          vocab_json: Json;
          requires_checkpoint: boolean;
        };
        Insert: {
          id: string;
          order_index: number;
          stage: ProficiencyStageDb;
          title: string;
          focus_skills: string;
          summary: string;
          why_it_matters: string;
          speaking_target_min?: number;
          objectives?: Json;
          vocab_json?: Json;
          requires_checkpoint?: boolean;
        };
        Update: {
          id?: string;
          order_index?: number;
          stage?: ProficiencyStageDb;
          title?: string;
          focus_skills?: string;
          summary?: string;
          why_it_matters?: string;
          speaking_target_min?: number;
          objectives?: Json;
          vocab_json?: Json;
          requires_checkpoint?: boolean;
        };
        Relationships: [];
      };
      lessons: {
        Row: {
          id: string;
          unit_id: string;
          order_index: number;
          title: string;
          lesson_type: LessonTypeDb;
          total_min: number;
          speaking_min: number;
          content_json: Json;
        };
        Insert: {
          id: string;
          unit_id: string;
          order_index: number;
          title: string;
          lesson_type?: LessonTypeDb;
          total_min?: number;
          speaking_min?: number;
          content_json?: Json;
        };
        Update: {
          id?: string;
          unit_id?: string;
          order_index?: number;
          title?: string;
          lesson_type?: LessonTypeDb;
          total_min?: number;
          speaking_min?: number;
          content_json?: Json;
        };
        Relationships: [
          {
            foreignKeyName: 'lessons_unit_id_fkey';
            columns: ['unit_id'];
            referencedRelation: 'units';
            referencedColumns: ['id'];
          },
        ];
      };
      lesson_progress: {
        Row: {
          id: string;
          user_id: string;
          lesson_id: string;
          completed_steps: number[];
          warmup_done: boolean;
          guided_speaking_done: boolean;
          grammar_answers: Json;
          grammar_checked: boolean;
          grammar_score: number | null;
          writing_draft: string;
          writing_evaluated: boolean;
          writing_feedback: string | null;
          milestone_awarded: boolean;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          lesson_id: string;
          completed_steps?: number[];
          warmup_done?: boolean;
          guided_speaking_done?: boolean;
          grammar_answers?: Json;
          grammar_checked?: boolean;
          grammar_score?: number | null;
          writing_draft?: string;
          writing_evaluated?: boolean;
          writing_feedback?: string | null;
          milestone_awarded?: boolean;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          lesson_id?: string;
          completed_steps?: number[];
          warmup_done?: boolean;
          guided_speaking_done?: boolean;
          grammar_answers?: Json;
          grammar_checked?: boolean;
          grammar_score?: number | null;
          writing_draft?: string;
          writing_evaluated?: boolean;
          writing_feedback?: string | null;
          milestone_awarded?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'lesson_progress_lesson_id_fkey';
            columns: ['lesson_id'];
            referencedRelation: 'lessons';
            referencedColumns: ['id'];
          },
        ];
      };
      speaking_sessions: {
        Row: {
          id: string;
          user_id: string;
          unit_id: string | null;
          lesson_id: string | null;
          topic_title: string;
          active_speaking_sec: number;
          overall_score: number | null;
          dimensions_json: Json;
          status: string;
          started_at: string;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          unit_id?: string | null;
          lesson_id?: string | null;
          topic_title: string;
          active_speaking_sec?: number;
          overall_score?: number | null;
          dimensions_json?: Json;
          status?: string;
          started_at?: string;
          completed_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          unit_id?: string | null;
          lesson_id?: string | null;
          topic_title?: string;
          active_speaking_sec?: number;
          overall_score?: number | null;
          dimensions_json?: Json;
          status?: string;
          started_at?: string;
          completed_at?: string | null;
        };
        Relationships: [];
      };
      speaking_turns: {
        Row: {
          id: string;
          session_id: string;
          turn_index: number;
          speaker: SpeakingSpeakerDb;
          transcript: string;
          duration_sec: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          turn_index: number;
          speaker: SpeakingSpeakerDb;
          transcript: string;
          duration_sec?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          session_id?: string;
          turn_index?: number;
          speaker?: SpeakingSpeakerDb;
          transcript?: string;
          duration_sec?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'speaking_turns_session_id_fkey';
            columns: ['session_id'];
            referencedRelation: 'speaking_sessions';
            referencedColumns: ['id'];
          },
        ];
      };
      coaching_cards: {
        Row: {
          id: string;
          session_id: string;
          focus_area: string;
          title: string;
          original_text: string;
          mistake_summary: string;
          explanation: string;
          improved_text: string;
          retried: boolean;
          retried_at: string | null;
        };
        Insert: {
          id?: string;
          session_id: string;
          focus_area: string;
          title: string;
          original_text: string;
          mistake_summary: string;
          explanation: string;
          improved_text: string;
          retried?: boolean;
          retried_at?: string | null;
        };
        Update: {
          id?: string;
          session_id?: string;
          focus_area?: string;
          title?: string;
          original_text?: string;
          mistake_summary?: string;
          explanation?: string;
          improved_text?: string;
          retried?: boolean;
          retried_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'coaching_cards_session_id_fkey';
            columns: ['session_id'];
            referencedRelation: 'speaking_sessions';
            referencedColumns: ['id'];
          },
        ];
      };
      vocab_progress: {
        Row: {
          user_id: string;
          unit_id: string;
          word: string;
          practiced: boolean;
          pronunciation_verified: boolean;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          unit_id: string;
          word: string;
          practiced?: boolean;
          pronunciation_verified?: boolean;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          unit_id?: string;
          word?: string;
          practiced?: boolean;
          pronunciation_verified?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      writing_submissions: {
        Row: {
          id: string;
          user_id: string;
          unit_id: string;
          lesson_id: string | null;
          source_type: WritingSourceTypeDb;
          draft_text: string;
          word_count: number;
          feedback_json: Json;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          unit_id: string;
          lesson_id?: string | null;
          source_type: WritingSourceTypeDb;
          draft_text?: string;
          word_count?: number;
          feedback_json?: Json;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          unit_id?: string;
          lesson_id?: string | null;
          source_type?: WritingSourceTypeDb;
          draft_text?: string;
          word_count?: number;
          feedback_json?: Json;
          updated_at?: string;
        };
        Relationships: [];
      };
      ielts_preferences: {
        Row: {
          user_id: string;
          selected_track: IeltsTrackDb;
          target_band: number;
          triage_completed_at: string | null;
          weakest_criteria: Json;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          selected_track?: IeltsTrackDb;
          target_band?: number;
          triage_completed_at?: string | null;
          weakest_criteria?: Json;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          selected_track?: IeltsTrackDb;
          target_band?: number;
          triage_completed_at?: string | null;
          weakest_criteria?: Json;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'ielts_preferences_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      ielts_lesson_progress: {
        Row: {
          id: string;
          user_id: string;
          lesson_id: string;
          module_id: IeltsSkillModuleDb;
          completed_stages: number[];
          core_micro_check_passed: boolean;
          mastery_passed: boolean;
          mastery_score_pct: number | null;
          estimated_band: number | null;
          mastery_payload: Json;
          recall_passed: boolean;
          recall_score_pct: number | null;
          milestone_awarded: boolean;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          lesson_id: string;
          module_id: IeltsSkillModuleDb;
          completed_stages?: number[];
          core_micro_check_passed?: boolean;
          mastery_passed?: boolean;
          mastery_score_pct?: number | null;
          estimated_band?: number | null;
          mastery_payload?: Json;
          recall_passed?: boolean;
          recall_score_pct?: number | null;
          milestone_awarded?: boolean;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          lesson_id?: string;
          module_id?: IeltsSkillModuleDb;
          completed_stages?: number[];
          core_micro_check_passed?: boolean;
          mastery_passed?: boolean;
          mastery_score_pct?: number | null;
          estimated_band?: number | null;
          mastery_payload?: Json;
          recall_passed?: boolean;
          recall_score_pct?: number | null;
          milestone_awarded?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'ielts_lesson_progress_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      ielts_recall_items: {
        Row: {
          id: string;
          user_id: string;
          lesson_id: string;
          item_key: string;
          error_genome_tag: string;
          interval_index: number;
          interval_days: number;
          next_due_at: string;
          last_reviewed_at: string | null;
          mastered: boolean;
        };
        Insert: {
          id?: string;
          user_id: string;
          lesson_id: string;
          item_key: string;
          error_genome_tag: string;
          interval_index?: number;
          interval_days?: number;
          next_due_at?: string;
          last_reviewed_at?: string | null;
          mastered?: boolean;
        };
        Update: {
          id?: string;
          user_id?: string;
          lesson_id?: string;
          item_key?: string;
          error_genome_tag?: string;
          interval_index?: number;
          interval_days?: number;
          next_due_at?: string;
          last_reviewed_at?: string | null;
          mastered?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'ielts_recall_items_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      ielts_mock_attempts: {
        Row: {
          id: string;
          user_id: string;
          slot_id: string;
          mode: IeltsMockModeDb;
          track: IeltsMockTrackDb;
          overall_band: number | null;
          paper_bands_json: Json;
          status: IeltsMockStatusDb;
          started_at: string;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          slot_id: string;
          mode: IeltsMockModeDb;
          track: IeltsMockTrackDb;
          overall_band?: number | null;
          paper_bands_json?: Json;
          status?: IeltsMockStatusDb;
          started_at?: string;
          completed_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          slot_id?: string;
          mode?: IeltsMockModeDb;
          track?: IeltsMockTrackDb;
          overall_band?: number | null;
          paper_bands_json?: Json;
          status?: IeltsMockStatusDb;
          started_at?: string;
          completed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'ielts_mock_attempts_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      oet_preferences: {
        Row: {
          user_id: string;
          selected_profession: OetProfessionDb;
          target_regulator: OetRegulatorDb;
          target_score: number;
          triage_completed_at: string | null;
          weakest_criteria: Json;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          selected_profession?: OetProfessionDb;
          target_regulator?: OetRegulatorDb;
          target_score?: number;
          triage_completed_at?: string | null;
          weakest_criteria?: Json;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          selected_profession?: OetProfessionDb;
          target_regulator?: OetRegulatorDb;
          target_score?: number;
          triage_completed_at?: string | null;
          weakest_criteria?: Json;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'oet_preferences_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      oet_lesson_progress: {
        Row: {
          id: string;
          user_id: string;
          lesson_id: string;
          module_id: OetSkillModuleDb;
          profession_track: OetProfessionTrackDb;
          completed_stages: number[];
          core_micro_check_passed: boolean;
          mastery_passed: boolean;
          mastery_score_pct: number | null;
          estimated_scaled_score: number | null;
          mastery_payload: Json;
          recall_passed: boolean;
          recall_score_pct: number | null;
          milestone_awarded: boolean;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          lesson_id: string;
          module_id: OetSkillModuleDb;
          profession_track?: OetProfessionTrackDb;
          completed_stages?: number[];
          core_micro_check_passed?: boolean;
          mastery_passed?: boolean;
          mastery_score_pct?: number | null;
          estimated_scaled_score?: number | null;
          mastery_payload?: Json;
          recall_passed?: boolean;
          recall_score_pct?: number | null;
          milestone_awarded?: boolean;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          lesson_id?: string;
          module_id?: OetSkillModuleDb;
          profession_track?: OetProfessionTrackDb;
          completed_stages?: number[];
          core_micro_check_passed?: boolean;
          mastery_passed?: boolean;
          mastery_score_pct?: number | null;
          estimated_scaled_score?: number | null;
          mastery_payload?: Json;
          recall_passed?: boolean;
          recall_score_pct?: number | null;
          milestone_awarded?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'oet_lesson_progress_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      oet_recall_items: {
        Row: {
          id: string;
          user_id: string;
          lesson_id: string;
          item_key: string;
          error_genome_tag: string;
          interval_index: number;
          interval_days: number;
          next_due_at: string;
          last_reviewed_at: string | null;
          mastered: boolean;
        };
        Insert: {
          id?: string;
          user_id: string;
          lesson_id: string;
          item_key: string;
          error_genome_tag: string;
          interval_index?: number;
          interval_days?: number;
          next_due_at?: string;
          last_reviewed_at?: string | null;
          mastered?: boolean;
        };
        Update: {
          id?: string;
          user_id?: string;
          lesson_id?: string;
          item_key?: string;
          error_genome_tag?: string;
          interval_index?: number;
          interval_days?: number;
          next_due_at?: string;
          last_reviewed_at?: string | null;
          mastered?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'oet_recall_items_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      oet_mock_attempts: {
        Row: {
          id: string;
          user_id: string;
          slot_id: string;
          mode: OetMockModeDb;
          profession_track: OetProfessionTrackDb;
          target_regulator: string;
          paper_scores_json: Json;
          regulator_passed: boolean | null;
          status: OetMockStatusDb;
          started_at: string;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          slot_id: string;
          mode: OetMockModeDb;
          profession_track: OetProfessionTrackDb;
          target_regulator?: string;
          paper_scores_json?: Json;
          regulator_passed?: boolean | null;
          status?: OetMockStatusDb;
          started_at?: string;
          completed_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          slot_id?: string;
          mode?: OetMockModeDb;
          profession_track?: OetProfessionTrackDb;
          target_regulator?: string;
          paper_scores_json?: Json;
          regulator_passed?: boolean | null;
          status?: OetMockStatusDb;
          started_at?: string;
          completed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'oet_mock_attempts_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      career_preferences: {
        Row: {
          user_id: string;
          selected_track: CareerTrackDb;
          target_employer_bar: CareerEmployerBarDb;
          experience_tier: CareerExperienceTierDb;
          diagnostic_completed_at: string | null;
          weakest_dimensions: Json;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          selected_track?: CareerTrackDb;
          target_employer_bar?: CareerEmployerBarDb;
          experience_tier?: CareerExperienceTierDb;
          diagnostic_completed_at?: string | null;
          weakest_dimensions?: Json;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          selected_track?: CareerTrackDb;
          target_employer_bar?: CareerEmployerBarDb;
          experience_tier?: CareerExperienceTierDb;
          diagnostic_completed_at?: string | null;
          weakest_dimensions?: Json;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'career_preferences_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      career_lesson_progress: {
        Row: {
          id: string;
          user_id: string;
          lesson_id: string;
          module_id: CareerSkillModuleDb;
          career_track: CareerTrackOrSharedDb;
          completed_stages: number[];
          core_micro_check_passed: boolean;
          mastery_passed: boolean;
          mastery_score_pct: number | null;
          estimated_bars_score: number | null;
          mastery_payload: Json;
          recall_passed: boolean;
          recall_score_pct: number | null;
          milestone_awarded: boolean;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          lesson_id: string;
          module_id: CareerSkillModuleDb;
          career_track?: CareerTrackOrSharedDb;
          completed_stages?: number[];
          core_micro_check_passed?: boolean;
          mastery_passed?: boolean;
          mastery_score_pct?: number | null;
          estimated_bars_score?: number | null;
          mastery_payload?: Json;
          recall_passed?: boolean;
          recall_score_pct?: number | null;
          milestone_awarded?: boolean;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          lesson_id?: string;
          module_id?: CareerSkillModuleDb;
          career_track?: CareerTrackOrSharedDb;
          completed_stages?: number[];
          core_micro_check_passed?: boolean;
          mastery_passed?: boolean;
          mastery_score_pct?: number | null;
          estimated_bars_score?: number | null;
          mastery_payload?: Json;
          recall_passed?: boolean;
          recall_score_pct?: number | null;
          milestone_awarded?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'career_lesson_progress_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      career_story_vault: {
        Row: {
          id: string;
          user_id: string;
          archetype_slot: CareerStoryArchetypeDb;
          story_title: string;
          situation_stakes: string;
          personal_i_actions: string;
          quantified_metric_result: string;
          transferable_reflection: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          archetype_slot: CareerStoryArchetypeDb;
          story_title?: string;
          situation_stakes?: string;
          personal_i_actions?: string;
          quantified_metric_result?: string;
          transferable_reflection?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          archetype_slot?: CareerStoryArchetypeDb;
          story_title?: string;
          situation_stakes?: string;
          personal_i_actions?: string;
          quantified_metric_result?: string;
          transferable_reflection?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'career_story_vault_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      career_recall_items: {
        Row: {
          id: string;
          user_id: string;
          lesson_id: string;
          item_key: string;
          error_genome_tag: string;
          interval_index: number;
          interval_days: number;
          next_due_at: string;
          last_reviewed_at: string | null;
          mastered: boolean;
        };
        Insert: {
          id?: string;
          user_id: string;
          lesson_id: string;
          item_key: string;
          error_genome_tag: string;
          interval_index?: number;
          interval_days?: number;
          next_due_at?: string;
          last_reviewed_at?: string | null;
          mastered?: boolean;
        };
        Update: {
          id?: string;
          user_id?: string;
          lesson_id?: string;
          item_key?: string;
          error_genome_tag?: string;
          interval_index?: number;
          interval_days?: number;
          next_due_at?: string;
          last_reviewed_at?: string | null;
          mastered?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'career_recall_items_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      career_mock_attempts: {
        Row: {
          id: string;
          user_id: string;
          slot_id: string;
          mode: CareerMockModeDb;
          career_track: CareerTrackOrSharedDb;
          target_employer_bar: string;
          dimension_scores_json: Json;
          hire_verdict: string;
          hire_passed: boolean | null;
          status: CareerMockStatusDb;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          slot_id: string;
          mode: CareerMockModeDb;
          career_track: CareerTrackOrSharedDb;
          target_employer_bar?: string;
          dimension_scores_json?: Json;
          hire_verdict?: string;
          hire_passed?: boolean | null;
          status?: CareerMockStatusDb;
          completed_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          slot_id?: string;
          mode?: CareerMockModeDb;
          career_track?: CareerTrackOrSharedDb;
          target_employer_bar?: string;
          dimension_scores_json?: Json;
          hire_verdict?: string;
          hire_passed?: boolean | null;
          status?: CareerMockStatusDb;
          completed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'career_mock_attempts_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      partner_speaking_rooms: {
        Row: {
          id: string;
          pair_code: string;
          host_user_id: string;
          host_display_name: string;
          guest_user_id: string | null;
          guest_display_name: string | null;
          topic_id: string;
          topic_title: string;
          task_prompt: string;
          active_round_idx: number;
          turns_json: Json;
          status: PartnerRoomStatusDb;
          xp_awarded_host: boolean;
          xp_awarded_guest: boolean;
          pair_expires_at: string;
          expires_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          pair_code: string;
          host_user_id: string;
          host_display_name: string;
          guest_user_id?: string | null;
          guest_display_name?: string | null;
          topic_id: string;
          topic_title: string;
          task_prompt: string;
          active_round_idx?: number;
          turns_json?: Json;
          status?: PartnerRoomStatusDb;
          xp_awarded_host?: boolean;
          xp_awarded_guest?: boolean;
          pair_expires_at?: string;
          expires_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          pair_code?: string;
          host_user_id?: string;
          host_display_name?: string;
          guest_user_id?: string | null;
          guest_display_name?: string | null;
          topic_id?: string;
          topic_title?: string;
          task_prompt?: string;
          active_round_idx?: number;
          turns_json?: Json;
          status?: PartnerRoomStatusDb;
          xp_awarded_host?: boolean;
          xp_awarded_guest?: boolean;
          pair_expires_at?: string;
          expires_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'partner_speaking_rooms_host_user_id_fkey';
            columns: ['host_user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'partner_speaking_rooms_guest_user_id_fkey';
            columns: ['guest_user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      olevel_preferences: {
        Row: {
          user_id: string;
          selected_track: OlevelTrackDb;
          target_grade: OlevelTargetGradeDb;
          exam_series: OlevelExamSeriesDb;
          triage_completed_at: string | null;
          weakest_aos: Json;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          selected_track?: OlevelTrackDb;
          target_grade?: OlevelTargetGradeDb;
          exam_series?: OlevelExamSeriesDb;
          triage_completed_at?: string | null;
          weakest_aos?: Json;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          selected_track?: OlevelTrackDb;
          target_grade?: OlevelTargetGradeDb;
          exam_series?: OlevelExamSeriesDb;
          triage_completed_at?: string | null;
          weakest_aos?: Json;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'olevel_preferences_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      olevel_lesson_progress: {
        Row: {
          id: string;
          user_id: string;
          lesson_id: string;
          module_id: OlevelSkillModuleDb;
          exam_track: OlevelTrackOrSharedDb;
          completed_stages: number[];
          core_micro_check_passed: boolean;
          mastery_passed: boolean;
          mastery_score_pct: number | null;
          estimated_grade_label: string | null;
          mastery_payload: Json;
          recall_passed: boolean;
          recall_score_pct: number | null;
          milestone_awarded: boolean;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          lesson_id: string;
          module_id: OlevelSkillModuleDb;
          exam_track?: OlevelTrackOrSharedDb;
          completed_stages?: number[];
          core_micro_check_passed?: boolean;
          mastery_passed?: boolean;
          mastery_score_pct?: number | null;
          estimated_grade_label?: string | null;
          mastery_payload?: Json;
          recall_passed?: boolean;
          recall_score_pct?: number | null;
          milestone_awarded?: boolean;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          lesson_id?: string;
          module_id?: OlevelSkillModuleDb;
          exam_track?: OlevelTrackOrSharedDb;
          completed_stages?: number[];
          core_micro_check_passed?: boolean;
          mastery_passed?: boolean;
          mastery_score_pct?: number | null;
          estimated_grade_label?: string | null;
          mastery_payload?: Json;
          recall_passed?: boolean;
          recall_score_pct?: number | null;
          milestone_awarded?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'olevel_lesson_progress_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      olevel_recall_items: {
        Row: {
          id: string;
          user_id: string;
          lesson_id: string;
          item_key: string;
          error_genome_tag: string;
          interval_index: number;
          interval_days: number;
          next_due_at: string;
          last_reviewed_at: string | null;
          mastered: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          lesson_id: string;
          item_key: string;
          error_genome_tag: string;
          interval_index?: number;
          interval_days?: number;
          next_due_at?: string;
          last_reviewed_at?: string | null;
          mastered?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          lesson_id?: string;
          item_key?: string;
          error_genome_tag?: string;
          interval_index?: number;
          interval_days?: number;
          next_due_at?: string;
          last_reviewed_at?: string | null;
          mastered?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'olevel_recall_items_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      olevel_mock_attempts: {
        Row: {
          id: string;
          user_id: string;
          slot_id: string;
          mode: OlevelMockModeDb;
          exam_track: OlevelTrackDb;
          target_grade: OlevelTargetGradeDb;
          ao_scores_json: Json;
          achieved_marks: number | null;
          max_marks: number | null;
          predicted_grade: string;
          passed_target: boolean;
          queued_genome_tags: string[];
          duration_sec: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          slot_id: string;
          mode: OlevelMockModeDb;
          exam_track: OlevelTrackDb;
          target_grade?: OlevelTargetGradeDb;
          ao_scores_json?: Json;
          achieved_marks?: number | null;
          max_marks?: number | null;
          predicted_grade?: string;
          passed_target?: boolean;
          queued_genome_tags?: string[];
          duration_sec?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          slot_id?: string;
          mode?: OlevelMockModeDb;
          exam_track?: OlevelTrackDb;
          target_grade?: OlevelTargetGradeDb;
          ao_scores_json?: Json;
          achieved_marks?: number | null;
          max_marks?: number | null;
          predicted_grade?: string;
          passed_target?: boolean;
          queued_genome_tags?: string[];
          duration_sec?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'olevel_mock_attempts_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      school_licenses: {
        Row: {
          id: string;
          school_id: string;
          plan_tier: CommercialPlanTierDb;
          status: LicenseStatusDb;
          allowed_pillars: string[];
          seat_limit: number;
          seats_used: number;
          starts_at: string;
          expires_at: string | null;
          billing_notes: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          school_id: string;
          plan_tier?: CommercialPlanTierDb;
          status?: LicenseStatusDb;
          allowed_pillars?: string[];
          seat_limit?: number;
          seats_used?: number;
          starts_at?: string;
          expires_at?: string | null;
          billing_notes?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          school_id?: string;
          plan_tier?: CommercialPlanTierDb;
          status?: LicenseStatusDb;
          allowed_pillars?: string[];
          seat_limit?: number;
          seats_used?: number;
          starts_at?: string;
          expires_at?: string | null;
          billing_notes?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'school_licenses_school_id_fkey';
            columns: ['school_id'];
            referencedRelation: 'schools';
            referencedColumns: ['id'];
          },
        ];
      };
      access_vouchers: {
        Row: {
          id: string;
          code_sha256: string;
          code_prefix: string;
          school_id: string | null;
          bundle_id: VoucherBundleIdDb;
          granted_pillars: string[];
          duration_days: number;
          max_redemptions: number;
          redemptions_count: number;
          expires_at: string | null;
          status: VoucherStatusDb;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          code_sha256: string;
          code_prefix: string;
          school_id?: string | null;
          bundle_id: VoucherBundleIdDb;
          granted_pillars: string[];
          duration_days?: number;
          max_redemptions?: number;
          redemptions_count?: number;
          expires_at?: string | null;
          status?: VoucherStatusDb;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          code_sha256?: string;
          code_prefix?: string;
          school_id?: string | null;
          bundle_id?: VoucherBundleIdDb;
          granted_pillars?: string[];
          duration_days?: number;
          max_redemptions?: number;
          redemptions_count?: number;
          expires_at?: string | null;
          status?: VoucherStatusDb;
          created_by?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'access_vouchers_school_id_fkey';
            columns: ['school_id'];
            referencedRelation: 'schools';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'access_vouchers_created_by_fkey';
            columns: ['created_by'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      student_entitlements: {
        Row: {
          id: string;
          user_id: string;
          voucher_id: string | null;
          source_type: EntitlementSourceTypeDb;
          bundle_id: VoucherBundleIdDb;
          granted_pillars: string[];
          activated_at: string;
          expires_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          voucher_id?: string | null;
          source_type: EntitlementSourceTypeDb;
          bundle_id: VoucherBundleIdDb;
          granted_pillars: string[];
          activated_at?: string;
          expires_at: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          voucher_id?: string | null;
          source_type?: EntitlementSourceTypeDb;
          bundle_id?: VoucherBundleIdDb;
          granted_pillars?: string[];
          activated_at?: string;
          expires_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'student_entitlements_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'student_entitlements_voucher_id_fkey';
            columns: ['voucher_id'];
            referencedRelation: 'access_vouchers';
            referencedColumns: ['id'];
          },
        ];
      };
      independent_learner_subscriptions: {
        Row: {
          user_id: string;
          trial_started_at: string;
          trial_ends_at: string;
          subscription_status: IndependentSubscriptionStatusDb;
          monthly_price_pkr: number;
          current_period_start: string | null;
          current_period_end: string | null;
          activated_by: string | null;
          billing_notes: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          trial_started_at?: string;
          trial_ends_at?: string;
          subscription_status?: IndependentSubscriptionStatusDb;
          monthly_price_pkr?: number;
          current_period_start?: string | null;
          current_period_end?: string | null;
          activated_by?: string | null;
          billing_notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          trial_started_at?: string;
          trial_ends_at?: string;
          subscription_status?: IndependentSubscriptionStatusDb;
          monthly_price_pkr?: number;
          current_period_start?: string | null;
          current_period_end?: string | null;
          activated_by?: string | null;
          billing_notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'independent_learner_subscriptions_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'independent_learner_subscriptions_activated_by_fkey';
            columns: ['activated_by'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      school_lab_workstations: {
        Row: {
          id: string;
          school_id: string;
          station_label: string;
          token_sha256: string;
          authorized_by: string | null;
          revoked_at: string | null;
          last_seen_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          school_id: string;
          station_label: string;
          token_sha256: string;
          authorized_by?: string | null;
          revoked_at?: string | null;
          last_seen_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          school_id?: string;
          station_label?: string;
          token_sha256?: string;
          authorized_by?: string | null;
          revoked_at?: string | null;
          last_seen_at?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'school_lab_workstations_school_id_fkey';
            columns: ['school_id'];
            referencedRelation: 'schools';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'school_lab_workstations_authorized_by_fkey';
            columns: ['authorized_by'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      student_personal_devices: {
        Row: {
          user_id: string;
          school_id: string;
          device_token_sha256: string;
          device_label: string;
          bound_at: string;
          last_seen_at: string;
          reset_count: number;
          last_reset_at: string | null;
          last_reset_by: string | null;
        };
        Insert: {
          user_id: string;
          school_id: string;
          device_token_sha256: string;
          device_label?: string;
          bound_at?: string;
          last_seen_at?: string;
          reset_count?: number;
          last_reset_at?: string | null;
          last_reset_by?: string | null;
        };
        Update: {
          user_id?: string;
          school_id?: string;
          device_token_sha256?: string;
          device_label?: string;
          bound_at?: string;
          last_seen_at?: string;
          reset_count?: number;
          last_reset_at?: string | null;
          last_reset_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'student_personal_devices_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'student_personal_devices_school_id_fkey';
            columns: ['school_id'];
            referencedRelation: 'schools';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'student_personal_devices_last_reset_by_fkey';
            columns: ['last_reset_by'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      award_fluency_xp: {
        Args: {
          p_user_id: string;
          p_amount: number;
          p_reason?: string;
        };
        Returns: number;
      };
      record_daily_streak: {
        Args: {
          p_user_id: string;
        };
        Returns: number;
      };
      get_my_teacher_school_id: {
        Args: Record<string, never>;
        Returns: string | null;
      };
      complete_spoken_placement: {
        Args: {
          p_user_id: string;
          p_recommended_stage: PlacedStageDb;
          p_xp_bonus?: number;
        };
        Returns: Json;
      };
      award_oet_lesson_xp: {
        Args: {
          p_lesson_id: string;
          p_amount?: number;
        };
        Returns: number;
      };
      award_career_lesson_xp: {
        Args: {
          p_lesson_id: string;
          p_amount?: number;
        };
        Returns: number;
      };
      award_olevel_lesson_xp: {
        Args: {
          p_lesson_id: string;
          p_amount?: number;
        };
        Returns: number;
      };
      claim_school_license_seat: {
        Args: {
          p_school_id: string;
        };
        Returns: Json;
      };
      release_school_license_seat: {
        Args: {
          p_school_id: string;
        };
        Returns: number;
      };
      redeem_access_voucher: {
        Args: {
          p_code_sha256: string;
        };
        Returns: Json;
      };
      issue_school_access_vouchers: {
        Args: {
          p_bundle_id: VoucherBundleIdDb;
          p_vouchers: Json;
          p_duration_days?: number;
          p_max_redemptions?: number;
          p_expires_at?: string | null;
        };
        Returns: Json;
      };
      revoke_school_access_voucher: {
        Args: {
          p_voucher_id: string;
        };
        Returns: Json;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
