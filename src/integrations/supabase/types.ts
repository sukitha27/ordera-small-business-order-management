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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      courier_platform_controls: {
        Row: { id: boolean; enabled: boolean; all_merchants: boolean; koombiyo_setup: boolean; koombiyo_test: boolean; updated_at: string }
        Insert: { id?: boolean; enabled?: boolean; all_merchants?: boolean; koombiyo_setup?: boolean; koombiyo_test?: boolean; updated_at?: string }
        Update: { enabled?: boolean; all_merchants?: boolean; koombiyo_setup?: boolean; koombiyo_test?: boolean }
        Relationships: []
      }
      courier_merchant_controls: {
        Row: { business_id: string; access: string; allow_setup: boolean; allow_test: boolean; updated_at: string }
        Insert: { business_id: string; access?: string; allow_setup?: boolean; allow_test?: boolean }
        Update: { access?: string; allow_setup?: boolean; allow_test?: boolean }
        Relationships: [{
          foreignKeyName: "courier_merchant_controls_business_id_fkey"
          columns: ["business_id"]
          isOneToOne: true
          referencedRelation: "businesses"
          referencedColumns: ["id"]
        }]
      }
      courier_preferences: {
        Row: { business_id: string; default_courier: string | null }
        Insert: { business_id: string; default_courier?: string | null }
        Update: { business_id?: string; default_courier?: string | null }
        Relationships: [{
          foreignKeyName: "courier_preferences_business_id_fkey"
          columns: ["business_id"]
          isOneToOne: true
          referencedRelation: "businesses"
          referencedColumns: ["id"]
        }]
      }
      courier_setups: {
        Row: { business_id: string; provider: string; stage: string }
        Insert: { business_id: string; provider: string; stage: string }
        Update: { business_id?: string; provider?: string; stage?: string }
        Relationships: [{
          foreignKeyName: "courier_setups_business_id_fkey"
          columns: ["business_id"]
          isOneToOne: false
          referencedRelation: "businesses"
          referencedColumns: ["id"]
        }]
      }
      order_tracking_links: {
        Row: { order_id: string; token: string; enabled: boolean; show_items: boolean; show_payment: boolean; show_contact: boolean; created_at: string }
        Insert: { order_id: string; token?: string; enabled?: boolean; show_items?: boolean; show_payment?: boolean; show_contact?: boolean; created_at?: string }
        Update: { token?: string; enabled?: boolean; show_items?: boolean; show_payment?: boolean; show_contact?: boolean }
        Relationships: []
      }
      businesses: {
        Row: {
          about_text: string | null
          address: string | null
          admin_notes: string | null
          business_name: string
          city: string | null
          created_at: string
          deletion_scheduled_at: string | null
          facebook_url: string | null
          id: string
          instagram_url: string | null
          is_suspended: boolean
          language: string
          last_active_at: string | null
          logo_url: string | null
          owner_name: string | null
          phone: string | null
          plan: string
          plan_order_limit: number
          public_form_enabled: boolean
          slug: string | null
          suspended_reason: string | null
          tagline: string | null
          theme_color: string
          trial_ends_at: string | null
          updated_at: string
          user_id: string
          whatsapp_number: string | null
          working_hours: string | null
        }
        Insert: {
          about_text?: string | null
          address?: string | null
          admin_notes?: string | null
          business_name?: string
          city?: string | null
          created_at?: string
          deletion_scheduled_at?: string | null
          facebook_url?: string | null
          id?: string
          instagram_url?: string | null
          is_suspended?: boolean
          language?: string
          last_active_at?: string | null
          logo_url?: string | null
          owner_name?: string | null
          phone?: string | null
          plan?: string
          plan_order_limit?: number
          public_form_enabled?: boolean
          slug?: string | null
          suspended_reason?: string | null
          tagline?: string | null
          theme_color?: string
          trial_ends_at?: string | null
          updated_at?: string
          user_id: string
          whatsapp_number?: string | null
          working_hours?: string | null
        }
        Update: {
          about_text?: string | null
          address?: string | null
          admin_notes?: string | null
          business_name?: string
          city?: string | null
          created_at?: string
          deletion_scheduled_at?: string | null
          facebook_url?: string | null
          id?: string
          instagram_url?: string | null
          is_suspended?: boolean
          language?: string
          last_active_at?: string | null
          logo_url?: string | null
          owner_name?: string | null
          phone?: string | null
          plan?: string
          plan_order_limit?: number
          public_form_enabled?: boolean
          slug?: string | null
          suspended_reason?: string | null
          tagline?: string | null
          theme_color?: string
          trial_ends_at?: string | null
          updated_at?: string
          user_id?: string
          whatsapp_number?: string | null
          working_hours?: string | null
        }
        Relationships: []
      }
      customers: {
        Row: {
          address: string | null
          business_id: string
          city: string | null
          created_at: string
          email: string | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          updated_at: string
        }
        Insert: {
          address?: string | null
          business_id: string
          city?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          business_id?: string
          city?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customers_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "admin_business_usage"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customers_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      order_events: {
        Row: {
          business_id: string
          created_at: string
          created_by: string | null
          event_type: string
          from_value: string | null
          id: string
          order_id: string
          to_value: string | null
        }
        Insert: {
          business_id: string
          created_at?: string
          created_by?: string | null
          event_type: string
          from_value?: string | null
          id?: string
          order_id: string
          to_value?: string | null
        }
        Update: {
          business_id?: string
          created_at?: string
          created_by?: string | null
          event_type?: string
          from_value?: string | null
          id?: string
          order_id?: string
          to_value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_events_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "admin_business_usage"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_events_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          business_id: string
          created_at: string
          id: string
          line_total: number
          order_id: string
          product_id: string | null
          product_name: string
          quantity: number
          unit_price: number
        }
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          line_total?: number
          order_id: string
          product_id?: string | null
          product_name: string
          quantity?: number
          unit_price?: number
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          line_total?: number
          order_id?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "admin_business_usage"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          business_id: string
          courier: string | null
          created_at: string
          customer_address: string | null
          customer_city: string | null
          customer_id: string | null
          customer_name: string
          customer_phone: string | null
          id: string
          inquiry_source: string | null
          is_inquiry: boolean
          notes: string | null
          order_number: string
          payment_method: string
          payment_status: string
          shipping_fee: number
          status: string
          subtotal: number
          total: number
          updated_at: string
          waybill_number: string | null
        }
        Insert: {
          business_id: string
          courier?: string | null
          created_at?: string
          customer_address?: string | null
          customer_city?: string | null
          customer_id?: string | null
          customer_name: string
          customer_phone?: string | null
          id?: string
          inquiry_source?: string | null
          is_inquiry?: boolean
          notes?: string | null
          order_number: string
          payment_method?: string
          payment_status?: string
          shipping_fee?: number
          status?: string
          subtotal?: number
          total?: number
          updated_at?: string
          waybill_number?: string | null
        }
        Update: {
          business_id?: string
          courier?: string | null
          created_at?: string
          customer_address?: string | null
          customer_city?: string | null
          customer_id?: string | null
          customer_name?: string
          customer_phone?: string | null
          id?: string
          inquiry_source?: string | null
          is_inquiry?: boolean
          notes?: string | null
          order_number?: string
          payment_method?: string
          payment_status?: string
          shipping_fee?: number
          status?: string
          subtotal?: number
          total?: number
          updated_at?: string
          waybill_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "admin_business_usage"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_slips: {
        Row: {
          business_id: string
          id: string
          image_path: string
          mime_type: string | null
          notes: string | null
          order_id: string
          rejection_reason: string | null
          slip_amount: number
          status: string
          uploaded_at: string
          uploaded_by: string | null
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          business_id: string
          id?: string
          image_path: string
          mime_type?: string | null
          notes?: string | null
          order_id: string
          rejection_reason?: string | null
          slip_amount: number
          status?: string
          uploaded_at?: string
          uploaded_by?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          business_id?: string
          id?: string
          image_path?: string
          mime_type?: string | null
          notes?: string | null
          order_id?: string
          rejection_reason?: string | null
          slip_amount?: number
          status?: string
          uploaded_at?: string
          uploaded_by?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_slips_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "admin_business_usage"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_slips_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_slips_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          business_id: string
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          price: number
          sku: string | null
          stock: number
          updated_at: string
        }
        Insert: {
          business_id: string
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name: string
          price?: number
          sku?: string | null
          stock?: number
          updated_at?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          price?: number
          sku?: string | null
          stock?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "admin_business_usage"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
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
    }
    Views: {
      admin_business_usage: {
        Row: {
          admin_notes: string | null
          business_name: string | null
          city: string | null
          created_at: string | null
          deletion_scheduled_at: string | null
          id: string | null
          is_suspended: boolean | null
          last_active_at: string | null
          last_order_at: string | null
          orders_this_month: number | null
          orders_total: number | null
          owner_name: string | null
          plan: string | null
          plan_order_limit: number | null
          public_form_enabled: boolean | null
          revenue_total: number | null
          slug: string | null
          suspended_reason: string | null
          trial_ends_at: string | null
          user_id: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      courier_access_for: { Args: { p_business_id: string }; Returns: { hub_enabled: boolean; setup_enabled: boolean; test_enabled: boolean }[] }
      track_order: { Args: { p_token: string }; Returns: Json }
      adjust_product_stock: {
        Args: { _delta: number; _product_id: string }
        Returns: undefined
      }
      businesses_due_for_purge: {
        Args: never
        Returns: {
          business_id: string
          user_id: string
        }[]
      }
      can_create_order: { Args: { business_uuid: string }; Returns: Json }
      current_business_id: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      recompute_order_payment_status: {
        Args: { _order_id: string }
        Returns: undefined
      }
      slug_is_available: { Args: { check_slug: string }; Returns: boolean }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
