// Hand-written subset of the database types for Phase 2.
// Once the local stack is running, regenerate with:  npm run types:gen
// (supabase gen types typescript --local > lib/supabase/types.ts)

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type UserRole = "admin" | "agent" | "client" | "referral";

export type CaseStatus =
  | "new"
  | "incomplete"
  | "in_review"
  | "approved"
  | "submitted"
  | "won"
  | "lost"
  | "stale";

export type CasePriority = "low" | "normal" | "high" | "urgent";

export interface Database {
  public: {
    Tables: {
      organizations: {
        Row: {
          id: string;
          name: string;
          slug: string;
          settings: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          settings?: Json;
          created_at?: string;
        };
        Update: {
          name?: string;
          slug?: string;
          settings?: Json;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          organization_id: string;
          role: UserRole;
          full_name: string | null;
          phone: string | null;
          avatar_url: string | null;
          notification_prefs: Json;
          is_approved: boolean;
          created_at: string;
        };
        Insert: {
          id: string;
          organization_id: string;
          role: UserRole;
          full_name?: string | null;
          phone?: string | null;
          avatar_url?: string | null;
          notification_prefs?: Json;
          is_approved?: boolean;
          created_at?: string;
        };
        Update: {
          full_name?: string | null;
          phone?: string | null;
          avatar_url?: string | null;
          notification_prefs?: Json;
          is_approved?: boolean;
          role?: UserRole;
        };
        Relationships: [];
      };
      cases: {
        Row: {
          id: string;
          organization_id: string;
          case_ref: string;
          customer_id: string | null;
          assigned_agent_id: string | null;
          referral_source_id: string | null;
          status: CaseStatus;
          priority: CasePriority;
          metadata: Json;
          tags: string[];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          case_ref?: string;
          customer_id?: string | null;
          assigned_agent_id?: string | null;
          referral_source_id?: string | null;
          status?: CaseStatus;
          priority?: CasePriority;
          metadata?: Json;
          tags?: string[];
        };
        Update: {
          customer_id?: string | null;
          assigned_agent_id?: string | null;
          referral_source_id?: string | null;
          status?: CaseStatus;
          priority?: CasePriority;
          metadata?: Json;
          tags?: string[];
        };
        Relationships: [];
      };
      documents: {
        Row: {
          id: string;
          case_id: string;
          organization_id: string;
          uploaded_by: string | null;
          storage_path: string;
          doc_type: string;
          ai_extraction: Json | null;
          review_status: "pending" | "approved" | "flagged";
          created_at: string;
        };
        Insert: {
          id?: string;
          case_id: string;
          organization_id: string;
          uploaded_by?: string | null;
          storage_path: string;
          doc_type: string;
          ai_extraction?: Json | null;
          review_status?: "pending" | "approved" | "flagged";
        };
        Update: {
          review_status?: "pending" | "approved" | "flagged";
          ai_extraction?: Json | null;
        };
        Relationships: [];
      };
      application_requirements: {
        Row: {
          id: string;
          organization_id: string;
          applies_to_role: "client" | "agent" | "referral";
          field_key: string;
          field_label: string;
          field_type: "form_field" | "document" | "signature";
          is_required: boolean;
          sort_order: number;
        };
        Insert: {
          id?: string;
          organization_id: string;
          applies_to_role: "client" | "agent" | "referral";
          field_key: string;
          field_label: string;
          field_type: "form_field" | "document" | "signature";
          is_required?: boolean;
          sort_order?: number;
        };
        Update: {
          field_key?: string;
          field_label?: string;
          field_type?: "form_field" | "document" | "signature";
          is_required?: boolean;
          sort_order?: number;
        };
        Relationships: [];
      };
      case_notes: {
        Row: {
          id: string;
          case_id: string;
          author_id: string | null;
          body: string;
          visibility: "internal" | "shared";
          created_at: string;
        };
        Insert: {
          id?: string;
          case_id: string;
          author_id?: string | null;
          body: string;
          visibility?: "internal" | "shared";
        };
        Update: {
          body?: string;
          visibility?: "internal" | "shared";
        };
        Relationships: [];
      };
      application_checks: {
        Row: {
          id: string;
          case_id: string;
          organization_id: string;
          checked_at: string;
          is_complete: boolean;
          missing_items: Json;
          triggered_by: "submission" | "update" | "manual" | "cron";
        };
        Insert: {
          id?: string;
          case_id: string;
          organization_id: string;
          checked_at?: string;
          is_complete: boolean;
          missing_items?: Json;
          triggered_by: "submission" | "update" | "manual" | "cron";
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      email_notifications: {
        Row: {
          id: string;
          organization_id: string;
          case_id: string | null;
          recipient_profile_id: string | null;
          recipient_email: string;
          template_key: string;
          subject: string | null;
          status: "queued" | "sent" | "failed" | "bounced" | "opened";
          provider_message_id: string | null;
          error_detail: string | null;
          sent_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          case_id?: string | null;
          recipient_profile_id?: string | null;
          recipient_email: string;
          template_key: string;
          subject?: string | null;
          status?: "queued" | "sent" | "failed" | "bounced" | "opened";
          provider_message_id?: string | null;
          error_detail?: string | null;
          sent_at?: string | null;
        };
        Update: {
          status?: "queued" | "sent" | "failed" | "bounced" | "opened";
          provider_message_id?: string | null;
          error_detail?: string | null;
          sent_at?: string | null;
        };
        Relationships: [];
      };
      messages: {
        Row: {
          id: string;
          case_id: string;
          sender_id: string;
          body: string;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          case_id: string;
          sender_id: string;
          body: string;
          read_at?: string | null;
        };
        Update: {
          read_at?: string | null;
        };
        Relationships: [];
      };
      chat_conversations: {
        Row: {
          id: string;
          organization_id: string;
          case_id: string | null;
          visitor_id: string | null;
          needs_human: boolean;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          case_id?: string | null;
          visitor_id?: string | null;
          needs_human?: boolean;
          metadata?: Json;
        };
        Update: {
          needs_human?: boolean;
          metadata?: Json;
          case_id?: string | null;
        };
        Relationships: [];
      };
      chat_messages: {
        Row: {
          id: string;
          conversation_id: string;
          role: "user" | "assistant" | "human_agent";
          content: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          role: "user" | "assistant" | "human_agent";
          content: string;
        };
        Update: {
          content?: string;
        };
        Relationships: [];
      };
      leads: {
        Row: {
          id: string;
          organization_id: string;
          name: string | null;
          email: string | null;
          phone: string | null;
          source: string | null;
          message: string | null;
          converted_case_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          name?: string | null;
          email?: string | null;
          phone?: string | null;
          source?: string | null;
          message?: string | null;
          converted_case_id?: string | null;
        };
        Update: {
          converted_case_id?: string | null;
        };
        Relationships: [];
      };
      automation_events: {
        Row: {
          id: string;
          organization_id: string;
          event_type: string;
          payload: Json;
          status: "pending" | "sent" | "failed";
          attempts: number;
          last_error: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          event_type: string;
          payload?: Json;
          status?: "pending" | "sent" | "failed";
          attempts?: number;
          last_error?: string | null;
        };
        Update: {
          status?: "pending" | "sent" | "failed";
          attempts?: number;
          last_error?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      referral_case_view: {
        Row: {
          id: string;
          case_ref: string;
          stage: CaseStatus;
          missing_item_count: number;
          created_at: string;
          updated_at: string;
        };
        Relationships: [];
      };
      referral_case_timeline: {
        Row: {
          case_id: string;
          case_ref: string;
          event_type: "referred" | "check_complete" | "check_incomplete";
          event_at: string;
          missing_item_count: number | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      fn_user_id_by_email: {
        Args: { p_email: string };
        Returns: string | null;
      };
    };
    Enums: Record<string, never>;
  };
}

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type CaseRow = Database["public"]["Tables"]["cases"]["Row"];
