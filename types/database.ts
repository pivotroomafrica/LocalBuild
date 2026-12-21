export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      ai_match_requests: {
        Row: {
          candidate_count: number
          client_key_hash: string
          completion_tokens: number | null
          created_at: string
          estimated_cost_usd: number | null
          id: string
          match_count: number
          model: string | null
          outcome: string
          prompt_tokens: number | null
          user_id: string | null
        }
        Insert: {
          candidate_count?: number
          client_key_hash: string
          completion_tokens?: number | null
          created_at?: string
          estimated_cost_usd?: number | null
          id?: string
          match_count?: number
          model?: string | null
          outcome: string
          prompt_tokens?: number | null
          user_id?: string | null
        }
        Update: {
          candidate_count?: number
          client_key_hash?: string
          completion_tokens?: number | null
          created_at?: string
          estimated_cost_usd?: number | null
          id?: string
          match_count?: number
          model?: string | null
          outcome?: string
          prompt_tokens?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      ai_onboarding_requests: {
        Row: {
          created_at: string
          estimated_cost_usd: number | null
          id: string
          input_tokens: number | null
          kind: string
          model: string | null
          outcome: string
          output_tokens: number | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          estimated_cost_usd?: number | null
          id?: string
          input_tokens?: number | null
          kind: string
          model?: string | null
          outcome: string
          output_tokens?: number | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          estimated_cost_usd?: number | null
          id?: string
          input_tokens?: number | null
          kind?: string
          model?: string | null
          outcome?: string
          output_tokens?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      booking_cancellations: {
        Row: {
          actor_type: string
          booking_id: string
          cancelled_at: string
          cancelled_by_user_id: string
          details: string | null
          financial_followup_required: boolean
          id: string
          policy_cutoff_met: boolean
          reason: string
        }
        Insert: {
          actor_type: string
          booking_id: string
          cancelled_at?: string
          cancelled_by_user_id: string
          details?: string | null
          financial_followup_required?: boolean
          id?: string
          policy_cutoff_met: boolean
          reason: string
        }
        Update: {
          actor_type?: string
          booking_id?: string
          cancelled_at?: string
          cancelled_by_user_id?: string
          details?: string | null
          financial_followup_required?: boolean
          id?: string
          policy_cutoff_met?: boolean
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_cancellations_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_cancellations_cancelled_by_user_id_fkey"
            columns: ["cancelled_by_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_change_requests: {
        Row: {
          booking_id: string
          created_at: string
          id: string
          proposed_end_at: string | null
          proposed_start_at: string | null
          reason: string
          requested_by: string
          requester_type: string
          responded_at: string | null
          status: string
        }
        Insert: {
          booking_id: string
          created_at?: string
          id?: string
          proposed_end_at?: string | null
          proposed_start_at?: string | null
          reason: string
          requested_by: string
          requester_type: string
          responded_at?: string | null
          status?: string
        }
        Update: {
          booking_id?: string
          created_at?: string
          id?: string
          proposed_end_at?: string | null
          proposed_start_at?: string | null
          reason?: string
          requested_by?: string
          requester_type?: string
          responded_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_change_requests_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_change_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_intake: {
        Row: {
          additional_context: string
          booking_id: string
          created_at: string
          discussion_topic: string
          id: string
          materials_to_review: string | null
          updated_at: string
        }
        Insert: {
          additional_context: string
          booking_id: string
          created_at?: string
          discussion_topic: string
          id?: string
          materials_to_review?: string | null
          updated_at?: string
        }
        Update: {
          additional_context?: string
          booking_id?: string
          created_at?: string
          discussion_topic?: string
          id?: string
          materials_to_review?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_intake_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_reschedules: {
        Row: {
          actor_type: string
          admin_override: boolean
          booking_id: string
          created_at: string
          id: string
          initiated_by_user_id: string
          new_end_at: string
          new_start_at: string
          old_end_at: string
          old_start_at: string
          reason: string | null
        }
        Insert: {
          actor_type: string
          admin_override?: boolean
          booking_id: string
          created_at?: string
          id?: string
          initiated_by_user_id: string
          new_end_at: string
          new_start_at: string
          old_end_at: string
          old_start_at: string
          reason?: string | null
        }
        Update: {
          actor_type?: string
          admin_override?: boolean
          booking_id?: string
          created_at?: string
          id?: string
          initiated_by_user_id?: string
          new_end_at?: string
          new_start_at?: string
          old_end_at?: string
          old_start_at?: string
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "booking_reschedules_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_reschedules_initiated_by_user_id_fkey"
            columns: ["initiated_by_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          base_price: number
          booking_reference: string
          booking_status: string
          calendar_event_id: string | null
          calendar_meeting_url: string | null
          calendar_sync_status: string
          calendar_synced_at: string | null
          commission_amount: number | null
          commission_rate: number | null
          created_at: string
          currency: string
          customer_id: string
          customer_timezone: string | null
          duration_minutes: number
          end_at: string
          expert_payout_amount: number | null
          expert_profile_id: string
          expert_timezone: string
          hold_expires_at: string | null
          id: string
          session_format: string
          session_type_id: string | null
          start_at: string
          total_price: number | null
          updated_at: string
          vat_amount: number | null
          vat_rate: number | null
        }
        Insert: {
          base_price: number
          booking_reference: string
          booking_status?: string
          calendar_event_id?: string | null
          calendar_meeting_url?: string | null
          calendar_sync_status?: string
          calendar_synced_at?: string | null
          commission_amount?: number | null
          commission_rate?: number | null
          created_at?: string
          currency?: string
          customer_id: string
          customer_timezone?: string | null
          duration_minutes: number
          end_at: string
          expert_payout_amount?: number | null
          expert_profile_id: string
          expert_timezone: string
          hold_expires_at?: string | null
          id?: string
          session_format: string
          session_type_id?: string | null
          start_at: string
          total_price?: number | null
          updated_at?: string
          vat_amount?: number | null
          vat_rate?: number | null
        }
        Update: {
          base_price?: number
          booking_reference?: string
          booking_status?: string
          calendar_event_id?: string | null
          calendar_meeting_url?: string | null
          calendar_sync_status?: string
          calendar_synced_at?: string | null
          commission_amount?: number | null
          commission_rate?: number | null
          created_at?: string
          currency?: string
          customer_id?: string
          customer_timezone?: string | null
          duration_minutes?: number
          end_at?: string
          expert_payout_amount?: number | null
          expert_profile_id?: string
          expert_timezone?: string
          hold_expires_at?: string | null
          id?: string
          session_format?: string
          session_type_id?: string | null
          start_at?: string
          total_price?: number | null
          updated_at?: string
          vat_amount?: number | null
          vat_rate?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "bookings_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_expert_profile_id_fkey"
            columns: ["expert_profile_id"]
            isOneToOne: false
            referencedRelation: "expert_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_session_type_id_fkey"
            columns: ["session_type_id"]
            isOneToOne: false
            referencedRelation: "expert_session_types"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_profiles: {
        Row: {
          company_name: string | null
          created_at: string
          current_role: string | null
          employment_type: string | null
          id: string
          industry_id: string | null
          linkedin_url: string | null
          updated_at: string
          user_id: string
          years_experience_range: string | null
        }
        Insert: {
          company_name?: string | null
          created_at?: string
          current_role?: string | null
          employment_type?: string | null
          id?: string
          industry_id?: string | null
          linkedin_url?: string | null
          updated_at?: string
          user_id: string
          years_experience_range?: string | null
        }
        Update: {
          company_name?: string | null
          created_at?: string
          current_role?: string | null
          employment_type?: string | null
          id?: string
          industry_id?: string | null
          linkedin_url?: string | null
          updated_at?: string
          user_id?: string
          years_experience_range?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customer_profiles_industry_id_fkey"
            columns: ["industry_id"]
            isOneToOne: false
            referencedRelation: "industries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      expert_availability_overrides: {
        Row: {
          created_at: string
          end_time: string | null
          expert_profile_id: string
          id: string
          original_date: string
          override_date: string | null
          override_type: string
          recurring_rule_id: string
          start_time: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          end_time?: string | null
          expert_profile_id: string
          id?: string
          original_date: string
          override_date?: string | null
          override_type: string
          recurring_rule_id: string
          start_time?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          end_time?: string | null
          expert_profile_id?: string
          id?: string
          original_date?: string
          override_date?: string | null
          override_type?: string
          recurring_rule_id?: string
          start_time?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "expert_availability_overrides_expert_profile_id_fkey"
            columns: ["expert_profile_id"]
            isOneToOne: false
            referencedRelation: "expert_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_availability_overrides_recurring_rule_id_fkey"
            columns: ["recurring_rule_id"]
            isOneToOne: false
            referencedRelation: "expert_monthly_availability_rules"
            referencedColumns: ["id"]
          },
        ]
      }
      expert_availability_settings: {
        Row: {
          created_at: string
          expert_profile_id: string
          timezone: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          expert_profile_id: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          expert_profile_id?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "expert_availability_settings_expert_profile_id_fkey"
            columns: ["expert_profile_id"]
            isOneToOne: true
            referencedRelation: "expert_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      expert_categories: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      expert_monthly_availability_rules: {
        Row: {
          created_at: string
          day_of_month: number
          end_time: string
          expert_profile_id: string
          id: string
          start_time: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          day_of_month: number
          end_time: string
          expert_profile_id: string
          id?: string
          start_time: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          day_of_month?: number
          end_time?: string
          expert_profile_id?: string
          id?: string
          start_time?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "expert_monthly_availability_rules_expert_profile_id_fkey"
            columns: ["expert_profile_id"]
            isOneToOne: false
            referencedRelation: "expert_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      expert_one_off_availability: {
        Row: {
          available_date: string
          created_at: string
          end_time: string
          expert_profile_id: string
          id: string
          start_time: string
          updated_at: string
        }
        Insert: {
          available_date: string
          created_at?: string
          end_time: string
          expert_profile_id: string
          id?: string
          start_time: string
          updated_at?: string
        }
        Update: {
          available_date?: string
          created_at?: string
          end_time?: string
          expert_profile_id?: string
          id?: string
          start_time?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "expert_one_off_availability_expert_profile_id_fkey"
            columns: ["expert_profile_id"]
            isOneToOne: false
            referencedRelation: "expert_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      expert_profile_categories: {
        Row: {
          category_id: string
          created_at: string
          expert_profile_id: string
          id: string
        }
        Insert: {
          category_id: string
          created_at?: string
          expert_profile_id: string
          id?: string
        }
        Update: {
          category_id?: string
          created_at?: string
          expert_profile_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expert_profile_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "expert_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_profile_categories_expert_profile_id_fkey"
            columns: ["expert_profile_id"]
            isOneToOne: false
            referencedRelation: "expert_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      expert_profiles: {
        Row: {
          application_status: string
          approved_at: string | null
          approved_by: string | null
          base_hourly_price: number | null
          career_highlights: string | null
          city: string | null
          country: string | null
          created_at: string
          current_company: string | null
          current_position: string | null
          donation_percent: number | null
          experience: Json
          expertise_summary: string | null
          headline: string | null
          hidden_fields: string[]
          id: string
          in_person_enabled: boolean
          languages: string[]
          linkedin_url: string | null
          monthly_hours: number | null
          onboarding_answers: Json | null
          online_enabled: boolean
          problems_help_with: string | null
          profile_image_path: string | null
          profile_status: string
          published_at: string | null
          published_by: string | null
          response_time: string | null
          review_message: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          short_bio: string | null
          slug: string
          submitted_at: string | null
          supported_ngo_id: string | null
          terms_accepted_at: string | null
          updated_at: string
          user_id: string
          who_i_help: string | null
          years_experience_range: string | null
        }
        Insert: {
          application_status?: string
          approved_at?: string | null
          approved_by?: string | null
          base_hourly_price?: number | null
          career_highlights?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          current_company?: string | null
          current_position?: string | null
          donation_percent?: number | null
          experience?: Json
          expertise_summary?: string | null
          headline?: string | null
          hidden_fields?: string[]
          id?: string
          in_person_enabled?: boolean
          languages?: string[]
          linkedin_url?: string | null
          monthly_hours?: number | null
          onboarding_answers?: Json | null
          online_enabled?: boolean
          problems_help_with?: string | null
          profile_image_path?: string | null
          profile_status?: string
          published_at?: string | null
          published_by?: string | null
          response_time?: string | null
          review_message?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          short_bio?: string | null
          slug: string
          submitted_at?: string | null
          supported_ngo_id?: string | null
          terms_accepted_at?: string | null
          updated_at?: string
          user_id: string
          who_i_help?: string | null
          years_experience_range?: string | null
        }
        Update: {
          application_status?: string
          approved_at?: string | null
          approved_by?: string | null
          base_hourly_price?: number | null
          career_highlights?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          current_company?: string | null
          current_position?: string | null
          donation_percent?: number | null
          experience?: Json
          expertise_summary?: string | null
          headline?: string | null
          hidden_fields?: string[]
          id?: string
          in_person_enabled?: boolean
          languages?: string[]
          linkedin_url?: string | null
          monthly_hours?: number | null
          onboarding_answers?: Json | null
          online_enabled?: boolean
          problems_help_with?: string | null
          profile_image_path?: string | null
          profile_status?: string
          published_at?: string | null
          published_by?: string | null
          response_time?: string | null
          review_message?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          short_bio?: string | null
          slug?: string
          submitted_at?: string | null
          supported_ngo_id?: string | null
          terms_accepted_at?: string | null
          updated_at?: string
          user_id?: string
          who_i_help?: string | null
          years_experience_range?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "expert_profiles_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_profiles_published_by_fkey"
            columns: ["published_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_profiles_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_profiles_supported_ngo_id_fkey"
            columns: ["supported_ngo_id"]
            isOneToOne: false
            referencedRelation: "ngos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      expert_reviews: {
        Row: {
          body: string
          booking_id: string
          created_at: string
          customer_id: string
          expert_profile_id: string
          hidden_by: string | null
          id: string
          is_hidden: boolean
          rating: number
          updated_at: string
        }
        Insert: {
          body: string
          booking_id: string
          created_at?: string
          customer_id: string
          expert_profile_id: string
          hidden_by?: string | null
          id?: string
          is_hidden?: boolean
          rating: number
          updated_at?: string
        }
        Update: {
          body?: string
          booking_id?: string
          created_at?: string
          customer_id?: string
          expert_profile_id?: string
          hidden_by?: string | null
          id?: string
          is_hidden?: boolean
          rating?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "expert_reviews_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_reviews_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_reviews_expert_profile_id_fkey"
            columns: ["expert_profile_id"]
            isOneToOne: false
            referencedRelation: "expert_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_reviews_hidden_by_fkey"
            columns: ["hidden_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      expert_session_types: {
        Row: {
          base_price: number
          created_at: string
          currency: string
          duration_minutes: number
          expert_profile_id: string
          id: string
          in_person_enabled: boolean
          is_active: boolean
          online_enabled: boolean
          updated_at: string
        }
        Insert: {
          base_price: number
          created_at?: string
          currency?: string
          duration_minutes: number
          expert_profile_id: string
          id?: string
          in_person_enabled?: boolean
          is_active?: boolean
          online_enabled?: boolean
          updated_at?: string
        }
        Update: {
          base_price?: number
          created_at?: string
          currency?: string
          duration_minutes?: number
          expert_profile_id?: string
          id?: string
          in_person_enabled?: boolean
          is_active?: boolean
          online_enabled?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "expert_session_types_expert_profile_id_fkey"
            columns: ["expert_profile_id"]
            isOneToOne: false
            referencedRelation: "expert_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      expert_weekly_availability_rules: {
        Row: {
          created_at: string
          day_of_week: number
          end_time: string
          expert_profile_id: string
          id: string
          start_time: string
        }
        Insert: {
          created_at?: string
          day_of_week: number
          end_time: string
          expert_profile_id: string
          id?: string
          start_time: string
        }
        Update: {
          created_at?: string
          day_of_week?: number
          end_time?: string
          expert_profile_id?: string
          id?: string
          start_time?: string
        }
        Relationships: [
          {
            foreignKeyName: "expert_weekly_availability_rules_expert_profile_id_fkey"
            columns: ["expert_profile_id"]
            isOneToOne: false
            referencedRelation: "expert_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      industries: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          slug: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
        }
        Relationships: []
      }
      integration_jobs: {
        Row: {
          attempt_count: number
          booking_id: string
          completed_at: string | null
          created_at: string
          dedupe_key: string
          id: string
          job_type: string
          last_attempt_at: string | null
          last_error: string | null
          payload: Json
          payment_id: string | null
          provider_id: string | null
          scheduled_for: string
          status: string
          updated_at: string
        }
        Insert: {
          attempt_count?: number
          booking_id: string
          completed_at?: string | null
          created_at?: string
          dedupe_key: string
          id?: string
          job_type: string
          last_attempt_at?: string | null
          last_error?: string | null
          payload?: Json
          payment_id?: string | null
          provider_id?: string | null
          scheduled_for?: string
          status?: string
          updated_at?: string
        }
        Update: {
          attempt_count?: number
          booking_id?: string
          completed_at?: string | null
          created_at?: string
          dedupe_key?: string
          id?: string
          job_type?: string
          last_attempt_at?: string | null
          last_error?: string | null
          payload?: Json
          payment_id?: string | null
          provider_id?: string | null
          scheduled_for?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "integration_jobs_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integration_jobs_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      ngos: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          name: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "ngos_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount_paid: number
          bank_used: string | null
          booking_id: string
          created_at: string
          currency: string
          customer_id: string
          expected_amount: number
          id: string
          initialized_at: string | null
          payment_method: string
          payment_status: string
          provider_mode: string | null
          provider_reference: string | null
          provider_status: string | null
          provider_tx_ref: string | null
          receipt_path: string | null
          rejection_reason: string | null
          submitted_at: string
          transaction_reference: string | null
          updated_at: string
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          amount_paid: number
          bank_used?: string | null
          booking_id: string
          created_at?: string
          currency?: string
          customer_id: string
          expected_amount: number
          id?: string
          initialized_at?: string | null
          payment_method?: string
          payment_status?: string
          provider_mode?: string | null
          provider_reference?: string | null
          provider_status?: string | null
          provider_tx_ref?: string | null
          receipt_path?: string | null
          rejection_reason?: string | null
          submitted_at?: string
          transaction_reference?: string | null
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          amount_paid?: number
          bank_used?: string | null
          booking_id?: string
          created_at?: string
          currency?: string
          customer_id?: string
          expected_amount?: number
          id?: string
          initialized_at?: string | null
          payment_method?: string
          payment_status?: string
          provider_mode?: string | null
          provider_reference?: string | null
          provider_status?: string | null
          provider_tx_ref?: string | null
          receipt_path?: string | null
          rejection_reason?: string | null
          submitted_at?: string
          transaction_reference?: string | null
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_settings: {
        Row: {
          commission_rate: number
          currency: string
          id: boolean
          manual_verification_threshold: number
          updated_at: string
          vat_rate: number
          waitlist_mode: boolean
          launched_at: string | null
        }
        Insert: {
          commission_rate?: number
          currency?: string
          id?: boolean
          manual_verification_threshold?: number
          updated_at?: string
          vat_rate?: number
          waitlist_mode?: boolean
        }
        Update: {
          commission_rate?: number
          currency?: string
          id?: boolean
          manual_verification_threshold?: number
          updated_at?: string
          vat_rate?: number
          waitlist_mode?: boolean
        }
        Relationships: []
      }
      profiles: {
        Row: {
          account_status: string
          city: string | null
          country: string | null
          created_at: string
          first_name: string | null
          full_name: string
          id: string
          last_name: string | null
          middle_name: string | null
          phone: string | null
          role: string
          terms_accepted_at: string | null
          updated_at: string
        }
        Insert: {
          account_status?: string
          city?: string | null
          country?: string | null
          created_at?: string
          first_name?: string | null
          full_name: string
          id: string
          last_name?: string | null
          middle_name?: string | null
          phone?: string | null
          role?: string
          terms_accepted_at?: string | null
          updated_at?: string
        }
        Update: {
          account_status?: string
          city?: string | null
          country?: string | null
          created_at?: string
          first_name?: string | null
          full_name?: string
          id?: string
          last_name?: string | null
          middle_name?: string | null
          phone?: string | null
          role?: string
          terms_accepted_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      email_bounces: {
        Row: {
          bounce_subtype: string | null
          bounce_type: string | null
          created_at: string
          email: string
          event: string
          id: number
          reason: string | null
          resend_email_id: string | null
          resolved_at: string | null
          subject: string | null
        }
        Insert: {
          bounce_subtype?: string | null
          bounce_type?: string | null
          created_at?: string
          email: string
          event: string
          id?: never
          reason?: string | null
          resend_email_id?: string | null
          resolved_at?: string | null
          subject?: string | null
        }
        Update: {
          bounce_subtype?: string | null
          bounce_type?: string | null
          created_at?: string
          email?: string
          event?: string
          id?: never
          reason?: string | null
          resend_email_id?: string | null
          resolved_at?: string | null
          subject?: string | null
        }
        Relationships: []
      }
      organizations: {
        Row: {
          city: string | null
          country: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          industry: string | null
          logo_path: string | null
          name: string
          needs: string[]
          offers: string[]
          open_to: string[]
          size_range: string | null
          slug: string
          suspended_at: string | null
          tin: string | null
          updated_at: string
          verification_status: string
          verified_at: string | null
          licence_path: string | null
          verification_requested_at: string | null
          verification_note: string | null
          verification_reviewed_by: string | null
          website: string | null
          plan: string
          company_type: string | null
          products_services: string[]
          regions_served: string[]
          matching_updated_at: string
          trial_started_at: string | null
          trial_first_match_at: string | null
          trial_ends_at: string | null
          trial_weekly_done: boolean
          trial_teaser_done: boolean
          trial_rewrites: number
          trial_converted_at: string | null
          bonus_month: boolean
          plan_period: string | null
          plan_started_at: string | null
          plan_expires_at: string | null
        }
        Insert: {
          city?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          industry?: string | null
          logo_path?: string | null
          name: string
          needs?: string[]
          offers?: string[]
          open_to?: string[]
          size_range?: string | null
          slug: string
          suspended_at?: string | null
          tin?: string | null
          updated_at?: string
          verification_status?: string
          verified_at?: string | null
          website?: string | null
        }
        Update: {
          city?: string | null
          country?: string | null
          description?: string | null
          industry?: string | null
          logo_path?: string | null
          name?: string
          needs?: string[]
          offers?: string[]
          open_to?: string[]
          size_range?: string | null
          website?: string | null
          company_type?: string | null
          products_services?: string[]
          regions_served?: string[]
        }
        Relationships: []
      }
      interests: {
        Row: {
          id: string
          org_id: string
          owner_user_id: string
          title: string
          raw_text: string
          objective: string | null
          category: string
          industries: string[]
          company_types: string[]
          needs: string[]
          regions: string[]
          commercial_terms: string | null
          qualifications: string | null
          timeframe: string | null
          constraints_text: string | null
          status: string
          visibility: string
          trial: boolean
          created_at: string
          updated_at: string
          activated_at: string | null
          last_activity_at: string
          matching_updated_at: string
          last_run_id: string | null
          remaining_count: number | null
          ran_out_at: string | null
        }
        Insert: Record<string, never>
        Update: Record<string, never>
        Relationships: []
      }
      interest_ai_requests: {
        Row: {
          id: number
          user_id: string
          org_id: string | null
          outcome: string
          model: string | null
          input_tokens: number | null
          output_tokens: number | null
          estimated_cost_usd: number | null
          created_at: string
        }
        Insert: {
          user_id: string
          org_id?: string | null
          outcome: string
          model?: string | null
          input_tokens?: number | null
          output_tokens?: number | null
          estimated_cost_usd?: number | null
        }
        Update: Record<string, never>
        Relationships: []
      }
      app_searches: {
        Row: {
          id: string
          org_id: string
          user_id: string
          query: string
          mode: string
          used_ai: boolean
          summary: string | null
          result: Json
          followup_status: string
          followup_note: string | null
          followup_at: string | null
          followup_closed_by: string | null
          created_at: string
        }
        Insert: Record<string, never>
        Update: Record<string, never>
        Relationships: []
      }
      app_notifications: {
        Row: {
          id: string
          user_id: string
          org_id: string | null
          kind: string
          title: string
          body: string
          url: string
          deliver_at: string
          read_at: string | null
          push_sent_at: string | null
          sms_to: string | null
          sms_text: string | null
          sms_sent_at: string | null
          dedupe_key: string
          created_at: string
        }
        Insert: Record<string, never>
        Update: Record<string, never>
        Relationships: []
      }
      weekly_runs: {
        Row: {
          id: string
          week_start: string
          status: string
          paid_only: boolean
          preview: Json
          prepared_at: string
          started_at: string | null
          started_by: string | null
          finished_at: string | null
          released_at: string | null
          released_by: string | null
          skip_reason: string | null
          interests_total: number
          interests_done: number
          pairs_scored: number
          opportunities_created: number
          explanations: number
          unmet_interests: number
          ran_out_interests: number
          resurfaced: number
          cost_etb: number
          auto_started: boolean
          auto_released: boolean
        }
        Insert: Record<string, never>
        Update: Record<string, never>
        Relationships: []
      }
      opportunities: {
        Row: {
          id: string
          interest_id: string
          org_id: string
          company_org_id: string
          run_id: string | null
          source: string
          score: number
          score_parts: Json
          reason: string | null
          reason_by_ai: boolean
          locked: boolean
          status: string
          visible_from: string | null
          seen_at: string | null
          resurface_run_id: string | null
          resurfaced_at: string | null
          update_note: string | null
          created_at: string
          updated_at: string
        }
        Insert: Record<string, never>
        Update: { reason?: string | null; reason_by_ai?: boolean; seen_at?: string | null }
        Relationships: []
      }
      interest_followups: {
        Row: {
          interest_id: string
          run_id: string | null
          status: string
          kind: string
          admin_note: string | null
          first_unmet_at: string
          updated_at: string
          handled_by: string | null
        }
        Insert: Record<string, never>
        Update: Record<string, never>
        Relationships: []
      }
      plan_orders: {
        Row: {
          id: string
          org_id: string
          created_by: string | null
          plan: string
          period: string
          amount: number
          currency: string
          method: string
          status: string
          tx_ref: string
          bank_reference: string | null
          provider_reference: string | null
          provider_status: string | null
          provider_mode: string | null
          review_note: string | null
          reviewed_by: string | null
          bonus_days: number
          credit_days: number
          period_start: string | null
          period_end: string | null
          paid_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: Record<string, never>
        Update: Record<string, never>
        Relationships: []
      }
      opportunity_notes: {
        Row: { id: string; opportunity_id: string; author_id: string | null; body: string; created_at: string }
        Insert: Record<string, never>
        Update: Record<string, never>
        Relationships: []
      }
      opportunity_events: {
        Row: { id: number; opportunity_id: string; from_status: string | null; to_status: string; actor_id: string | null; at: string }
        Insert: Record<string, never>
        Update: Record<string, never>
        Relationships: []
      }
      organization_members: {
        Row: { areas: string[]; joined_at: string; org_id: string; role: string; status: string; user_id: string }
        Insert: { areas?: string[]; joined_at?: string; org_id: string; role?: string; status?: string; user_id: string }
        Update: { areas?: string[]; role?: string; status?: string }
        Relationships: []
      }
      organization_invites: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          created_at: string
          email: string | null
          id: string
          invited_by: string | null
          org_id: string
          phone: string | null
          role: string
          status: string
        }
        Insert: {
          email?: string | null
          id?: string
          invited_by?: string | null
          org_id: string
          phone?: string | null
          role?: string
          status?: string
        }
        Update: { status?: string }
        Relationships: []
      }
      managed_experts: {
        Row: { created_at: string; expert_user_id: string; manager_id: string }
        Insert: { created_at?: string; expert_user_id: string; manager_id: string }
        Update: { created_at?: string; expert_user_id?: string; manager_id?: string }
        Relationships: []
      }
      page_views: {
        Row: {
          created_at: string
          device: string
          id: number
          path: string
          referrer_host: string | null
          signed_in: boolean
          visitor_id: string
        }
        Insert: {
          created_at?: string
          device?: string
          id?: never
          path: string
          referrer_host?: string | null
          signed_in?: boolean
          visitor_id: string
        }
        Update: {
          created_at?: string
          device?: string
          id?: never
          path?: string
          referrer_host?: string | null
          signed_in?: boolean
          visitor_id?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          installed_app: boolean
          last_used_at: string | null
          p256dh: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          installed_app?: boolean
          last_used_at?: string | null
          p256dh: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          installed_app?: boolean
          last_used_at?: string | null
          p256dh?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      receipt_requests: {
        Row: {
          booking_id: string
          customer_id: string
          file_path: string | null
          id: string
          issued_at: string | null
          issued_by: string | null
          note: string | null
          receipt_name: string
          requested_at: string
          status: string
          tin: string | null
        }
        Insert: {
          booking_id: string
          customer_id: string
          file_path?: string | null
          id?: string
          issued_at?: string | null
          issued_by?: string | null
          note?: string | null
          receipt_name: string
          requested_at?: string
          status?: string
          tin?: string | null
        }
        Update: {
          booking_id?: string
          customer_id?: string
          file_path?: string | null
          id?: string
          issued_at?: string | null
          issued_by?: string | null
          note?: string | null
          receipt_name?: string
          requested_at?: string
          status?: string
          tin?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "receipt_requests_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "receipt_requests_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "receipt_requests_issued_by_fkey"
            columns: ["issued_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      waitlist_signups: {
        Row: {
          city: string | null
          country: string | null
          created_at: string
          email: string | null
          email_key: string
          full_name: string
          id: string
          interest: string | null
          notified_at: string | null
          phone: string | null
        }
        Insert: {
          city?: string | null
          country?: string | null
          created_at?: string
          email?: string | null
          email_key: string
          full_name: string
          id?: string
          interest?: string | null
          notified_at?: string | null
          phone?: string | null
        }
        Update: {
          city?: string | null
          country?: string | null
          created_at?: string
          email?: string | null
          email_key?: string
          full_name?: string
          id?: string
          interest?: string | null
          notified_at?: string | null
          phone?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_platform_terms: { Args: never; Returns: undefined }
      add_expert_monthly_rule: {
        Args: {
          p_day_of_month: number
          p_end_time: string
          p_start_time: string
        }
        Returns: string
      }
      add_expert_one_off_availability: {
        Args: {
          p_available_date: string
          p_end_time: string
          p_start_time: string
        }
        Returns: string
      }
      admin_backfill_booking_integrations: {
        Args: { p_booking_id: string }
        Returns: undefined
      }
      admin_cancel_booking: {
        Args: { p_booking_reference: string; p_reason: string }
        Returns: undefined
      }
      admin_analytics: { Args: { p_days?: number }; Returns: Json }
      admin_managers: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          full_name: string
          email: string
          phone: string | null
          account_status: string
          experts: number
          approved: number
          created_at: string
        }[]
      }
      create_organization: {
        Args: {
          p_name: string
          p_industry?: string
          p_size_range?: string
          p_country?: string
          p_city?: string
          p_website?: string
        }
        Returns: string
      }
      my_organizations: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          name: string
          slug: string
          role: string
          verification_status: string
          logo_path: string | null
        }[]
      }
      org_add_or_invite: {
        Args: { p_org: string; p_email?: string; p_phone?: string; p_role?: string }
        Returns: string
      }
      claim_my_org_invites: { Args: Record<PropertyKey, never>; Returns: string[] }
      org_remove_member: { Args: { p_org: string; p_user: string }; Returns: undefined }
      org_revoke_invite: { Args: { p_invite: string }; Returns: undefined }
      org_team: {
        Args: { p_org: string }
        Returns: { user_id: string; full_name: string | null; role: string; areas: string[]; joined_at: string }[]
      }
      is_org_member: { Args: { p_org: string }; Returns: boolean }
      admin_set_org_plan: { Args: { p_org: string; p_plan: string }; Returns: undefined }
      free_appearance_info: { Args: { p_org: string }; Returns: Json }
      org_seats: { Args: { p_org: string }; Returns: Json }
      org_ai_allowance: { Args: { p_org: string }; Returns: Json }
      save_app_search: {
        Args: { p_org: string; p_query: string; p_mode: string; p_used_ai: boolean; p_summary: string | null; p_result: Json }
        Returns: string
      }
      my_searches_today: { Args: Record<string, never>; Returns: number }
      request_search_followup: { Args: { p_search: string }; Returns: undefined }
      admin_search_followups: {
        Args: Record<string, never>
        Returns: {
          id: string
          org_id: string
          org_name: string
          org_plan: string
          user_name: string
          query: string
          summary: string | null
          followup_at: string
        }[]
      }
      admin_close_search_followup: { Args: { p_search: string; p_note: string }; Returns: undefined }
      search_companies: {
        Args: { p_org: string; p_terms: string[]; p_regions?: string[]; p_limit?: number }
        Returns: {
          id: string
          name: string
          industry: string | null
          company_type: string | null
          city: string | null
          regions_served: string[]
          offers: string[]
          products_services: string[]
          description: string | null
          size_range: string | null
          rank: number
        }[]
      }
      company_card: {
        Args: { p_org: string; p_company: string }
        Returns: {
          id: string
          name: string
          industry: string | null
          company_type: string | null
          city: string | null
          regions_served: string[]
          offers: string[]
          description: string | null
        }[]
      }
      start_direct_outreach: { Args: { p_org: string; p_company: string; p_body: string }; Returns: string }
      start_outreach: { Args: { p_opportunity: string; p_body: string }; Returns: string }
      respond_outreach: { Args: { p_thread: string; p_accept: boolean }; Returns: undefined }
      send_outreach_message: { Args: { p_thread: string; p_body: string }; Returns: undefined }
      share_outreach_contact: { Args: { p_thread: string }; Returns: undefined }
      propose_outreach_meeting: { Args: { p_thread: string; p_at: string; p_place: string }; Returns: undefined }
      block_outreach: { Args: { p_thread: string }; Returns: undefined }
      report_outreach: { Args: { p_thread: string; p_reason: string }; Returns: undefined }
      mark_outreach_read: { Args: { p_thread: string }; Returns: undefined }
      my_unread_outreach: { Args: { p_org: string }; Returns: number }
      outreach_thread: { Args: { p_thread: string }; Returns: Json }
      my_outreach_threads: {
        Args: { p_org: string }
        Returns: {
          id: string
          direction: string
          status: string
          other_name: string
          other_verified: boolean
          interest_title: string | null
          last_message_at: string
          preview: string | null
          unread: boolean
          opportunity_id: string | null
          other_org: string
        }[]
      }
      outreach_thread_messages: {
        Args: { p_thread: string }
        Returns: {
          id: string
          kind: string
          body: string
          meeting_at: string | null
          meeting_place: string | null
          created_at: string
          mine: boolean
          my_company: boolean
          sender_name: string | null
        }[]
      }
      request_org_verification: { Args: { p_org: string; p_tin: string; p_licence_path: string }; Returns: undefined }
      admin_review_org_verification: { Args: { p_org: string; p_approve: boolean; p_note?: string | null }; Returns: undefined }
      my_unread_notifications: { Args: Record<string, never>; Returns: number }
      mark_my_notifications_read: { Args: Record<string, never>; Returns: number }
      claim_due_pushes: {
        Args: { p_limit?: number }
        Returns: { id: string; user_id: string; title: string; body: string; url: string; kind: string }[]
      }
      claim_due_sms: { Args: { p_limit?: number }; Returns: { id: string; sms_to: string; sms_text: string }[] }
      admin_set_launch_date: { Args: { p_date: string | null }; Returns: undefined }
      admin_set_org_verification: { Args: { p_org: string; p_status: string }; Returns: undefined }
      interest_allowance: {
        Args: { p_org: string }
        Returns: { plan: string; monthly_limit: number; used_this_month: number }[]
      }
      trial_info: {
        Args: { p_org: string }
        Returns: {
          state: string
          started_at: string | null
          first_match_at: string | null
          ends_at: string | null
          visible_count: number
          locked_count: number
          rewrites_left: number
          bonus_until: string | null
          bonus_month: boolean
          used_elsewhere: boolean
        }[]
      }
      plan_price: { Args: { p_plan: string; p_period: string }; Returns: number }
      create_plan_order: {
        Args: { p_org: string; p_plan: string; p_period: string; p_method: string; p_provider_mode?: string }
        Returns: { order_id: string; tx_ref: string; amount: number; currency: string }[]
      }
      mark_plan_order_failed: { Args: { p_order: string; p_reason: string }; Returns: undefined }
      submit_plan_bank_reference: { Args: { p_order: string; p_reference: string }; Returns: undefined }
      finalize_plan_order: {
        Args: {
          p_tx_ref: string
          p_verified_status: string
          p_verified_amount: number | null
          p_verified_currency: string | null
          p_verified_tx_ref?: string
          p_provider_reference?: string
          p_provider_mode?: string
        }
        Returns: { final_status: string; org_id: string; newly_paid: boolean }[]
      }
      admin_review_plan_order: { Args: { p_order: string; p_approve: boolean; p_note?: string }; Returns: string }
      expire_plans: { Args: Record<PropertyKey, never>; Returns: number }
      save_interest: { Args: { p_org: string; p: Json; p_activate?: boolean; p_id?: string }; Returns: string }
      set_interest_status: { Args: { p_id: string; p_status: string }; Returns: undefined }
      weekly_preview: { Args: { p_paid_only?: boolean }; Returns: Json }
      weekly_prepare: { Args: Record<PropertyKey, never>; Returns: string }
      weekly_start: { Args: { p_run: string; p_paid_only?: boolean }; Returns: undefined }
      weekly_process_batch: { Args: { p_run: string; p_batch?: number }; Returns: number }
      weekly_record_explanations: { Args: { p_run: string; p_count: number; p_cost_etb: number }; Returns: undefined }
      weekly_release: { Args: { p_run: string }; Returns: string }
      weekly_skip: { Args: { p_run: string; p_reason: string }; Returns: undefined }
      weekly_qa_sample: {
        Args: { p_run: string; p_n?: number }
        Returns: {
          opportunity_id: string
          interest_title: string
          interest_org: string
          company_name: string
          score: number
          reason: string | null
        }[]
      }
      my_opportunities: {
        Args: { p_org: string }
        Returns: {
          id: string
          interest_id: string
          interest_title: string
          status: string
          score: number
          reason: string | null
          visible_from: string
          seen_at: string | null
          company_name: string
          company_city: string | null
          company_industry: string | null
          company_type: string | null
          company_offers: string[]
          company_regions: string[]
          company_description: string | null
          company_verified: boolean
          mutual: boolean
          note_count: number
          resurfaced: boolean
          update_note: string | null
        }[]
      }
      my_interest_followups: {
        Args: { p_org: string }
        Returns: { interest_id: string; status: string; first_unmet_at: string; kind: string }[]
      }
      interest_widen_options: {
        Args: { p_interest: string }
        Returns: { kind: string; value: string; label: string; gain: number }[]
      }
      widen_interest: { Args: { p_interest: string; p_kind: string; p_value?: string }; Returns: number }
      admin_unmet_interests: {
        Args: { p_status?: string }
        Returns: {
          interest_id: string
          status: string
          admin_note: string | null
          first_unmet_at: string
          updated_at: string
          title: string
          raw_text: string
          category: string
          needs: string[]
          regions: string[]
          company_types: string[]
          industries: string[]
          timeframe: string | null
          commercial_terms: string | null
          qualifications: string | null
          interest_status: string
          org_name: string
          org_plan: string
          org_city: string | null
          owner_name: string | null
          kind: string
          shown_count: number
        }[]
      }
      admin_update_followup: { Args: { p_interest: string; p_status: string; p_note: string }; Returns: undefined }
      admin_add_opportunity: { Args: { p_interest: string; p_company_org: string; p_reason: string }; Returns: string }
      set_opportunity_status: { Args: { p_id: string; p_status: string }; Returns: undefined }
      add_opportunity_note: { Args: { p_id: string; p_body: string }; Returns: string }
      is_org_admin: { Args: { p_org: string }; Returns: boolean }
      normalize_phone: { Args: { p_phone: string }; Returns: string }
      manager_experts: {
        Args: Record<PropertyKey, never>
        Returns: {
          expert_user_id: string
          full_name: string
          phone: string | null
          application_status: string
          is_published: boolean
          enrolled_at: string
        }[]
      }
      is_managed_expert: { Args: { p_user_id: string }; Returns: boolean }
      admin_people: {
        Args: { p_kind?: string }
        Returns: {
          account_status: string
          application_status: string
          bookings_as_client: number
          bookings_as_expert: number
          city: string
          country: string
          created_at: string
          email: string
          expert_profile_id: string
          full_name: string
          phone: string
          profile_status: string
          role: string
          user_id: string
        }[]
      }
      admin_person: {
        Args: { p_user_id: string }
        Returns: {
          account_status: string
          application_status: string
          city: string
          client_job_title: string
          client_linkedin: string
          company_name: string
          country: string
          created_at: string
          email: string
          expert_linkedin: string
          expert_profile_id: string
          expert_slug: string
          full_name: string
          last_sign_in_at: string
          phone: string
          profile_status: string
          role: string
          user_id: string
        }[]
      }
      admin_release_booking_reservation: {
        Args: { p_booking_id: string }
        Returns: undefined
      }
      admin_reschedule_booking: {
        Args: {
          p_booking_reference: string
          p_new_start_at: string
          p_reason: string
        }
        Returns: undefined
      }
      admin_retry_integration_job: {
        Args: { p_job_id: string }
        Returns: undefined
      }
      advance_booking_to_awaiting_payment: {
        Args: { p_booking_id: string }
        Returns: undefined
      }
      booking_hold_minutes: { Args: never; Returns: number }
      booking_horizon_days: { Args: never; Returns: number }
      booking_min_notice_hours: { Args: never; Returns: number }
      booking_slot_increment_minutes: { Args: never; Returns: number }
      cancel_customer_booking: {
        Args: {
          p_booking_reference: string
          p_details?: string
          p_reason: string
        }
        Returns: undefined
      }
      cancel_expert_booking: {
        Args: { p_booking_reference: string; p_reason: string }
        Returns: undefined
      }
      chapa_checkout_hold_minutes: { Args: never; Returns: number }
      create_booking_hold: {
        Args: {
          p_customer_timezone?: string
          p_duration_minutes: number
          p_expert_slug: string
          p_session_format: string
          p_start_at: string
        }
        Returns: {
          booking_id: string
          booking_reference: string
        }[]
      }
      create_chapa_payment_attempt: {
        Args: { p_booking_reference: string; p_provider_mode?: string }
        Returns: {
          currency: string
          expected_amount: number
          payment_id: string
          provider_tx_ref: string
        }[]
      }
      customer_cancel_cutoff_hours: { Args: never; Returns: number }
      customer_reschedule_cutoff_hours: { Args: never; Returns: number }
      decline_expert_reschedule_request: {
        Args: { p_request_id: string }
        Returns: undefined
      }
      expert_all_raw_windows_for_date: {
        Args: { p_date: string; p_expert_profile_id: string }
        Returns: {
          end_time: string
          start_time: string
        }[]
      }
      expert_booked_minutes_between: {
        Args: {
          p_exclude_booking_id?: string
          p_expert_profile_id: string
          p_from: string
          p_to: string
        }
        Returns: number
      }
      expert_merged_windows_for_date: {
        Args: { p_date: string; p_expert_profile_id: string }
        Returns: {
          end_time: string
          start_time: string
        }[]
      }
      expert_month_total_minutes: {
        Args: {
          p_exclude_one_off_id?: string
          p_exclude_original_date?: string
          p_exclude_override_id?: string
          p_exclude_rule_id?: string
          p_expert_profile_id: string
          p_month: number
          p_year: number
        }
        Returns: number
      }
      expert_public_stats: {
        Args: { p_expert_profile_id: string }
        Returns: {
          is_top_expert: boolean
          rating_avg: number
          review_count: number
          sessions_completed: number
        }[]
      }
      expert_recurring_and_override_windows_for_date: {
        Args: {
          p_date: string
          p_exclude_override_id?: string
          p_expert_profile_id: string
        }
        Returns: {
          end_time: string
          start_time: string
        }[]
      }
      expert_window_is_available: {
        Args: {
          p_date: string
          p_end_time: string
          p_expert_profile_id: string
          p_start_time: string
        }
        Returns: boolean
      }
      finalize_chapa_payment: {
        Args: {
          p_provider_mode?: string
          p_provider_reference?: string
          p_provider_tx_ref: string
          p_verified_amount: number
          p_verified_currency: string
          p_verified_status: string
          p_verified_tx_ref?: string
        }
        Returns: {
          final_booking_status: string
          final_payment_status: string
          newly_finalized: boolean
        }[]
      }
      generate_booking_reference: { Args: never; Returns: string }
      generate_chapa_tx_ref: { Args: never; Returns: string }
      get_bookable_slots: {
        Args: {
          p_customer_timezone?: string
          p_duration_minutes: number
          p_exclude_booking_id?: string
          p_expert_slug: string
          p_range_end: string
          p_range_start: string
          p_session_format: string
        }
        Returns: {
          end_at: string
          expert_timezone: string
          start_at: string
        }[]
      }
      get_booking_notification_context: {
        Args: { p_booking_id: string }
        Returns: {
          booking_reference: string
          booking_status: string
          customer_email: string
          customer_full_name: string
          customer_id: string
          customer_timezone: string
          discussion_topic: string
          duration_minutes: number
          end_at: string
          expert_email: string
          expert_full_name: string
          expert_timezone: string
          expert_user_id: string
          session_format: string
          start_at: string
        }[]
      }
      get_customer_context_for_booking: {
        Args: { p_booking_id: string }
        Returns: {
          company_name: string
          current_role: string
          employment_type: string
          full_name: string
          industry_name: string
          linkedin_url: string
          years_experience_range: string
        }[]
      }
      get_expert_context_for_booking: {
        Args: { p_booking_id: string }
        Returns: {
          full_name: string
          headline: string
          profile_image_path: string
          slug: string
        }[]
      }
      get_expert_directory_public: {
        Args: never
        Returns: {
          category_names: string[]
          current_company: string
          current_position: string
          full_name: string
          headline: string
          in_person_enabled: boolean
          online_enabled: boolean
          profile_image_path: string
          slug: string
          starting_price: number
        }[]
      }
      get_expert_directory_public_v2: {
        Args: never
        Returns: {
          category_names: string[]
          current_company: string
          current_position: string
          full_name: string
          headline: string
          in_person_enabled: boolean
          is_top_expert: boolean
          languages: string[]
          online_enabled: boolean
          profile_image_path: string
          rating_avg: number
          review_count: number
          sessions_completed: number
          slug: string
          starting_duration_minutes: number
          starting_price: number
        }[]
      }
      get_expert_giving_public: {
        Args: { p_slug?: string }
        Returns: {
          ngo_name: string
          slug: string
        }[]
      }
      get_expert_match_candidates_public: {
        Args: never
        Returns: {
          category_names: string[]
          current_company: string
          current_position: string
          expertise_summary: string
          full_name: string
          headline: string
          problems_help_with: string
          slug: string
          who_i_help: string
        }[]
      }
      get_expert_profile_public: {
        Args: { p_slug: string }
        Returns: {
          career_highlights: string
          category_names: string[]
          city: string
          country: string
          current_company: string
          current_position: string
          expertise_summary: string
          full_name: string
          headline: string
          in_person_enabled: boolean
          linkedin_url: string
          online_enabled: boolean
          problems_help_with: string
          profile_image_path: string
          short_bio: string
          slug: string
          who_i_help: string
          years_experience_range: string
        }[]
      }
      get_expert_profile_public_v2: {
        Args: { p_slug: string }
        Returns: {
          career_highlights: string
          category_names: string[]
          city: string
          country: string
          current_company: string
          current_position: string
          experience: Json
          expertise_summary: string
          full_name: string
          headline: string
          in_person_enabled: boolean
          is_top_expert: boolean
          languages: string[]
          linkedin_url: string
          online_enabled: boolean
          problems_help_with: string
          profile_image_path: string
          rating_avg: number
          response_time: string
          review_count: number
          sessions_completed: number
          short_bio: string
          slug: string
          who_i_help: string
          years_experience_range: string
        }[]
      }
      get_expert_reviews_public: {
        Args: { p_slug: string }
        Returns: {
          body: string
          created_at: string
          duration_minutes: number
          rating: number
          reviewer_name: string
        }[]
      }
      get_expert_session_types_public: {
        Args: { p_slug: string }
        Returns: {
          base_price: number
          currency: string
          duration_minutes: number
          in_person_enabled: boolean
          online_enabled: boolean
          slug: string
        }[]
      }
      get_expert_slug_for_booking: {
        Args: { p_booking_id: string }
        Returns: string
      }
      get_platform_stats_public: {
        Args: never
        Returns: {
          clients_served: number
          live_experts: number
          sessions_booked: number
          topics: number
        }[]
      }
      integration_max_attempts: { Args: never; Returns: number }
      is_admin: { Args: never; Returns: boolean }
      is_booked_expert_photo: {
        Args: { object_name: string }
        Returns: boolean
      }
      is_published_expert_photo: {
        Args: { object_name: string }
        Returns: boolean
      }
      join_waitlist: {
        Args: {
          p_city: string
          p_country: string
          p_email: string
          p_full_name: string
          p_interest: string
          p_phone: string
        }
        Returns: string
      }
      manual_payment_verification_hold_hours: { Args: never; Returns: number }
      mark_own_chapa_payment_failed: {
        Args: { p_payment_id: string; p_reason?: string }
        Returns: undefined
      }
      max_expert_monthly_availability_minutes: {
        Args: { p_expert_profile_id?: string }
        Returns: number
      }
      payment_rejection_grace_minutes: { Args: never; Returns: number }
      register_booking_cancellation_jobs: {
        Args: { p_booking_id: string; p_cancellation_id: string }
        Returns: undefined
      }
      register_booking_confirmation_jobs: {
        Args: { p_booking_id: string }
        Returns: undefined
      }
      register_booking_reschedule_jobs: {
        Args: { p_booking_id: string; p_reschedule_id: string }
        Returns: undefined
      }
      register_payment_rejected_job: {
        Args: { p_payment_id: string }
        Returns: undefined
      }
      reject_manual_payment: {
        Args: { p_payment_id: string; p_reason: string }
        Returns: undefined
      }
      release_booking_reservation: {
        Args: { p_booking_id: string }
        Returns: undefined
      }
      remove_expert_month_override: {
        Args: { p_override_id: string }
        Returns: undefined
      }
      remove_expert_monthly_rule: {
        Args: { p_rule_id: string }
        Returns: undefined
      }
      remove_expert_one_off_availability: {
        Args: { p_id: string }
        Returns: undefined
      }
      request_expert_reschedule: {
        Args: {
          p_booking_reference: string
          p_proposed_start_at?: string
          p_reason: string
        }
        Returns: undefined
      }
      reschedule_booking: {
        Args: {
          p_booking_reference: string
          p_new_start_at: string
          p_reason?: string
        }
        Returns: undefined
      }
      resolve_own_approved_expert_profile_id: { Args: never; Returns: string }
      save_booking_intake: {
        Args: {
          p_additional_context: string
          p_booking_id: string
          p_discussion_topic: string
          p_materials_to_review?: string
        }
        Returns: string
      }
      session_reminder_offsets_minutes: { Args: never; Returns: number[] }
      set_expert_availability_plan: {
        Args: {
          p_days: number[]
          p_mode: string
          p_monthly_hours: number
          p_windows: Json
        }
        Returns: undefined
      }
      set_expert_availability_timezone: {
        Args: { p_timezone: string }
        Returns: undefined
      }
      set_expert_month_override: {
        Args: {
          p_end_time?: string
          p_original_date: string
          p_override_date?: string
          p_override_type: string
          p_recurring_rule_id: string
          p_start_time?: string
        }
        Returns: string
      }
      set_waitlist_mode: { Args: { p_on: boolean }; Returns: boolean }
      submit_expert_review: {
        Args: { p_body: string; p_booking_reference: string; p_rating: number }
        Returns: string
      }
      submit_manual_payment: {
        Args: {
          p_amount_paid: number
          p_bank_used: string
          p_booking_reference: string
          p_receipt_path?: string
          p_transaction_reference: string
        }
        Returns: string
      }
      update_expert_monthly_rule: {
        Args: {
          p_day_of_month: number
          p_end_time: string
          p_rule_id: string
          p_start_time: string
        }
        Returns: undefined
      }
      update_expert_one_off_availability: {
        Args: {
          p_available_date: string
          p_end_time: string
          p_id: string
          p_start_time: string
        }
        Returns: undefined
      }
      validate_availability_time_range: {
        Args: { p_end_time: string; p_start_time: string }
        Returns: undefined
      }
      validate_day_of_month: {
        Args: { p_day_of_month: number }
        Returns: undefined
      }
      verify_manual_payment: {
        Args: { p_payment_id: string }
        Returns: undefined
      }
      waitlist_mode: { Args: never; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
