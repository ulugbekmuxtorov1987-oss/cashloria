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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      analytics_events: {
        Row: {
          created_at: string
          event_type: string
          id: number
          lesson_slug: string | null
          path: string | null
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type: string
          id?: number
          lesson_slug?: string | null
          path?: string | null
          visitor_id?: string | null
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: number
          lesson_slug?: string | null
          path?: string | null
          visitor_id?: string | null
        }
        Relationships: []
      }
      content_blocks: {
        Row: {
          body: string
          id: string
          key: string
          label: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          id?: string
          key: string
          label: string
          status?: string
          title?: string
          updated_at?: string
        }
        Update: {
          body?: string
          id?: string
          key?: string
          label?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      friendships: {
        Row: {
          created_at: string
          id: string
          recipient_id: string
          requester_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          recipient_id: string
          requester_id: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          recipient_id?: string
          requester_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "friendships_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friendships_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_sources: {
        Row: {
          id: string
          lesson_id: string
          organization: string | null
          published_on: string | null
          sort_order: number
          title: string
          url: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          lesson_id: string
          organization?: string | null
          published_on?: string | null
          sort_order?: number
          title: string
          url: string
        }
        Update: {
          id?: string
          lesson_id?: string
          organization?: string | null
          published_on?: string | null
          sort_order?: number
          title?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_sources_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lessons: {
        Row: {
          category: string
          challenge: NonNullable<Json>
          created_at: string
          difficulty: string
          emoji: string
          example: NonNullable<Json>
          explanation: NonNullable<Json>
          id: string
          interactive: Json | null
          level_id: string | null
          minutes: number
          recap: NonNullable<Json>
          slug: string
          sort_order: number
          status: string
          summary: string
          title: string
          updated_at: string
          xp: number
        }
        ComputedFields: never
        Insert: {
          category?: string
          challenge?: NonNullable<Json>
          created_at?: string
          difficulty?: string
          emoji?: string
          example?: NonNullable<Json>
          explanation?: NonNullable<Json>
          id?: string
          interactive?: Json | null
          level_id?: string | null
          minutes?: number
          recap?: NonNullable<Json>
          slug: string
          sort_order?: number
          status?: string
          summary?: string
          title: string
          updated_at?: string
          xp?: number
        }
        Update: {
          category?: string
          challenge?: NonNullable<Json>
          created_at?: string
          difficulty?: string
          emoji?: string
          example?: NonNullable<Json>
          explanation?: NonNullable<Json>
          id?: string
          interactive?: Json | null
          level_id?: string | null
          minutes?: number
          recap?: NonNullable<Json>
          slug?: string
          sort_order?: number
          status?: string
          summary?: string
          title?: string
          updated_at?: string
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "lessons_level_id_fkey"
            columns: ["level_id"]
            isOneToOne: false
            referencedRelation: "levels"
            referencedColumns: ["id"]
          },
        ]
      }
      levels: {
        Row: {
          created_at: string
          emoji: string
          id: string
          locked: boolean
          number: number
          published: boolean
          sort_order: number
          subtitle: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji?: string
          id?: string
          locked?: boolean
          number: number
          published?: boolean
          sort_order?: number
          subtitle?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          locked?: boolean
          number?: number
          published?: boolean
          sort_order?: number
          subtitle?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          language: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          language?: string
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          language?: string
          username?: string | null
        }
        Relationships: []
      }
      quiz_questions: {
        Row: {
          accepts: NonNullable<Json>
          answer: string
          explanation: string
          id: string
          kind: string
          lesson_id: string
          options: NonNullable<Json>
          prompt: string
          sort_order: number
          type: string
          xp: number
        }
        ComputedFields: never
        Insert: {
          accepts?: NonNullable<Json>
          answer?: string
          explanation?: string
          id?: string
          kind?: string
          lesson_id: string
          options?: NonNullable<Json>
          prompt: string
          sort_order?: number
          type?: string
          xp?: number
        }
        Update: {
          accepts?: NonNullable<Json>
          answer?: string
          explanation?: string
          id?: string
          kind?: string
          lesson_id?: string
          options?: NonNullable<Json>
          prompt?: string
          sort_order?: number
          type?: string
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "quiz_questions_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      site_settings: {
        Row: {
          author_name: string
          avatar_url: string | null
          contact_email: string | null
          default_language: string
          extra_links: NonNullable<Json>
          favicon_url: string | null
          ga_measurement_id: string | null
          id: number
          instagram_url: string | null
          logo_url: string | null
          seo_description: string | null
          seo_title: string | null
          site_description: string
          site_name: string
          social_image_url: string | null
          telegram_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_name?: string
          avatar_url?: string | null
          contact_email?: string | null
          default_language?: string
          extra_links?: NonNullable<Json>
          favicon_url?: string | null
          ga_measurement_id?: string | null
          id?: number
          instagram_url?: string | null
          logo_url?: string | null
          seo_description?: string | null
          seo_title?: string | null
          site_description?: string
          site_name?: string
          social_image_url?: string | null
          telegram_url?: string | null
          updated_at?: string
        }
        Update: {
          author_name?: string
          avatar_url?: string | null
          contact_email?: string | null
          default_language?: string
          extra_links?: NonNullable<Json>
          favicon_url?: string | null
          ga_measurement_id?: string | null
          id?: number
          instagram_url?: string | null
          logo_url?: string | null
          seo_description?: string | null
          seo_title?: string | null
          site_description?: string
          site_name?: string
          social_image_url?: string | null
          telegram_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      user_progress: {
        Row: {
          achievements: NonNullable<Json>
          challenges: NonNullable<Json>
          country: string
          created_at: string
          favorites: NonNullable<Json>
          language: string
          lessons: NonNullable<Json>
          streak: NonNullable<Json>
          updated_at: string
          user_id: string
          xp: number
        }
        ComputedFields: never
        Insert: {
          achievements?: NonNullable<Json>
          challenges?: NonNullable<Json>
          country?: string
          created_at?: string
          favorites?: NonNullable<Json>
          language?: string
          lessons?: NonNullable<Json>
          streak?: NonNullable<Json>
          updated_at?: string
          user_id: string
          xp?: number
        }
        Update: {
          achievements?: NonNullable<Json>
          challenges?: NonNullable<Json>
          country?: string
          created_at?: string
          favorites?: NonNullable<Json>
          language?: string
          lessons?: NonNullable<Json>
          streak?: NonNullable<Json>
          updated_at?: string
          user_id?: string
          xp?: number
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      username_login_attempts: {
        Row: {
          attempts: number
          key: string
          window_started: string
        }
        ComputedFields: never
        Insert: {
          attempts: number
          key: string
          window_started?: string
        }
        Update: {
          attempts?: number
          key?: string
          window_started?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      consume_username_login_attempt: {
        Args: { _key: string; _limit: number }
        Returns: boolean
      }
      find_friend: {
        Args: { _username: string }
        Returns: {
          user_id: string
          username: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      my_friendships: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          id: string
          recipient_id: string
          requester_id: string
          status: string
          username: string
        }[]
      }
      my_friendships_page: {
        Args: { _offset?: number }
        Returns: {
          created_at: string
          id: string
          recipient_id: string
          requester_id: string
          status: string
          username: string
        }[]
      }
      respond_friend_request: {
        Args: { _action: string; _id: string }
        Returns: undefined
      }
      send_friend_request: { Args: { _username: string }; Returns: string }
    }
    Enums: {
      app_role: "admin" | "user"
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
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
