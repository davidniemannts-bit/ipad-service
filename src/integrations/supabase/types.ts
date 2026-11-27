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
      access_codes: {
        Row: {
          attempts: number
          code_hash: string
          created_at: string
          expires_at: string
          id: string
          used_at: string | null
        }
        Insert: {
          attempts?: number
          code_hash: string
          created_at?: string
          expires_at: string
          id?: string
          used_at?: string | null
        }
        Update: {
          attempts?: number
          code_hash?: string
          created_at?: string
          expires_at?: string
          id?: string
          used_at?: string | null
        }
        Relationships: []
      }
      access_sessions: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          method: string
          token_hash: string
        }
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          method: string
          token_hash: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          method?: string
          token_hash?: string
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          access_session_hours: number
          address: string | null
          allow_customer_cancel: boolean
          allow_customer_requests: boolean
          company_name: string
          contact_email: string | null
          contact_phone: string | null
          currency: string
          default_due_days: number
          id: number
          loan_default_days: number
          logo_url: string | null
          notify_cancellations: boolean
          notify_new_requests: boolean
          privacy_note: string | null
          updated_at: string
        }
        Insert: {
          access_session_hours?: number
          address?: string | null
          allow_customer_cancel?: boolean
          allow_customer_requests?: boolean
          company_name?: string
          contact_email?: string | null
          contact_phone?: string | null
          currency?: string
          default_due_days?: number
          id?: number
          loan_default_days?: number
          logo_url?: string | null
          notify_cancellations?: boolean
          notify_new_requests?: boolean
          privacy_note?: string | null
          updated_at?: string
        }
        Update: {
          access_session_hours?: number
          address?: string | null
          allow_customer_cancel?: boolean
          allow_customer_requests?: boolean
          company_name?: string
          contact_email?: string | null
          contact_phone?: string | null
          currency?: string
          default_due_days?: number
          id?: number
          loan_default_days?: number
          logo_url?: string | null
          notify_cancellations?: boolean
          notify_new_requests?: boolean
          privacy_note?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      customers: {
        Row: {
          address: string | null
          created_at: string
          email: string | null
          first_name: string
          id: string
          last_name: string
          phone: string | null
        }
        Insert: {
          address?: string | null
          created_at?: string
          email?: string | null
          first_name: string
          id?: string
          last_name: string
          phone?: string | null
        }
        Update: {
          address?: string | null
          created_at?: string
          email?: string | null
          first_name?: string
          id?: string
          last_name?: string
          phone?: string | null
        }
        Relationships: []
      }
      deposit_movements: {
        Row: {
          amount: number
          created_at: string
          deposit_id: string
          id: string
          kind: string
        }
        Insert: {
          amount: number
          created_at?: string
          deposit_id: string
          id?: string
          kind: string
        }
        Update: {
          amount?: number
          created_at?: string
          deposit_id?: string
          id?: string
          kind?: string
        }
        Relationships: [
          {
            foreignKeyName: "deposit_movements_deposit_id_fkey"
            columns: ["deposit_id"]
            isOneToOne: false
            referencedRelation: "deposits"
            referencedColumns: ["id"]
          },
        ]
      }
      deposits: {
        Row: {
          amount: number
          client_ref: string | null
          customer_id: string
          id: string
          issued_at: string
          notes: string | null
          product_id: string | null
          product_name: string
          refunded_at: string | null
          returned_at: string | null
          status: Database["public"]["Enums"]["deposit_status"]
        }
        Insert: {
          amount: number
          client_ref?: string | null
          customer_id: string
          id?: string
          issued_at?: string
          notes?: string | null
          product_id?: string | null
          product_name: string
          refunded_at?: string | null
          returned_at?: string | null
          status?: Database["public"]["Enums"]["deposit_status"]
        }
        Update: {
          amount?: number
          client_ref?: string | null
          customer_id?: string
          id?: string
          issued_at?: string
          notes?: string | null
          product_id?: string | null
          product_name?: string
          refunded_at?: string | null
          returned_at?: string | null
          status?: Database["public"]["Enums"]["deposit_status"]
        }
        Relationships: [
          {
            foreignKeyName: "deposits_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deposits_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      loans: {
        Row: {
          client_ref: string | null
          created_at: string
          customer_id: string
          due_date: string | null
          id: string
          loan_no: number
          loaned_at: string
          notes: string | null
          product_id: string | null
          product_name: string
          returned_at: string | null
          signature: string
          signed_at: string
          status: Database["public"]["Enums"]["loan_status"]
        }
        Insert: {
          client_ref?: string | null
          created_at?: string
          customer_id: string
          due_date?: string | null
          id?: string
          loan_no?: never
          loaned_at?: string
          notes?: string | null
          product_id?: string | null
          product_name: string
          returned_at?: string | null
          signature: string
          signed_at?: string
          status?: Database["public"]["Enums"]["loan_status"]
        }
        Update: {
          client_ref?: string | null
          created_at?: string
          customer_id?: string
          due_date?: string | null
          id?: string
          loan_no?: never
          loaned_at?: string
          notes?: string | null
          product_id?: string | null
          product_name?: string
          returned_at?: string | null
          signature?: string
          signed_at?: string
          status?: Database["public"]["Enums"]["loan_status"]
        }
        Relationships: [
          {
            foreignKeyName: "loans_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loans_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          active: boolean
          category: string | null
          created_at: string
          deposit_amount: number
          description: string | null
          id: string
          image_url: string | null
          name: string
          price: number
          product_type: Database["public"]["Enums"]["product_type"]
          stock: number
        }
        Insert: {
          active?: boolean
          category?: string | null
          created_at?: string
          deposit_amount?: number
          description?: string | null
          id?: string
          image_url?: string | null
          name: string
          price?: number
          product_type?: Database["public"]["Enums"]["product_type"]
          stock?: number
        }
        Update: {
          active?: boolean
          category?: string | null
          created_at?: string
          deposit_amount?: number
          description?: string | null
          id?: string
          image_url?: string | null
          name?: string
          price?: number
          product_type?: Database["public"]["Enums"]["product_type"]
          stock?: number
        }
        Relationships: []
      }
      repair_orders: {
        Row: {
          access_code_hash: string | null
          cancelled_at: string | null
          contact_note: string | null
          created_at: string
          customer_id: string
          device: string
          due_date: string | null
          id: string
          issue: string
          model: string | null
          needs_attention: boolean
          notes: string | null
          order_no: number
          photo_paths: string[]
          picked_up_at: string | null
          price: number
          signature_data: string | null
          source: string
          status: Database["public"]["Enums"]["repair_status"]
        }
        Insert: {
          access_code_hash?: string | null
          cancelled_at?: string | null
          contact_note?: string | null
          created_at?: string
          customer_id: string
          device: string
          due_date?: string | null
          id?: string
          issue: string
          model?: string | null
          needs_attention?: boolean
          notes?: string | null
          order_no?: never
          photo_paths?: string[]
          picked_up_at?: string | null
          price?: number
          signature_data?: string | null
          source?: string
          status?: Database["public"]["Enums"]["repair_status"]
        }
        Update: {
          access_code_hash?: string | null
          cancelled_at?: string | null
          contact_note?: string | null
          created_at?: string
          customer_id?: string
          device?: string
          due_date?: string | null
          id?: string
          issue?: string
          model?: string | null
          needs_attention?: boolean
          notes?: string | null
          order_no?: never
          photo_paths?: string[]
          picked_up_at?: string | null
          price?: number
          signature_data?: string | null
          source?: string
          status?: Database["public"]["Enums"]["repair_status"]
        }
        Relationships: [
          {
            foreignKeyName: "repair_orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_requests: {
        Row: {
          created_at: string
          customer_user_id: string | null
          decided_at: string | null
          decision_note: string | null
          device: string
          email: string
          first_name: string
          id: string
          issue: string
          last_name: string
          model: string | null
          phone: string | null
          privacy_accepted_at: string | null
          repair_order_id: string | null
          signature_data: string | null
          status: string
        }
        Insert: {
          created_at?: string
          customer_user_id?: string | null
          decided_at?: string | null
          decision_note?: string | null
          device: string
          email: string
          first_name: string
          id?: string
          issue: string
          last_name: string
          model?: string | null
          phone?: string | null
          privacy_accepted_at?: string | null
          repair_order_id?: string | null
          signature_data?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          customer_user_id?: string | null
          decided_at?: string | null
          decision_note?: string | null
          device?: string
          email?: string
          first_name?: string
          id?: string
          issue?: string
          last_name?: string
          model?: string | null
          phone?: string | null
          privacy_accepted_at?: string | null
          repair_order_id?: string | null
          signature_data?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "repair_requests_repair_order_id_fkey"
            columns: ["repair_order_id"]
            isOneToOne: false
            referencedRelation: "repair_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      sale_items: {
        Row: {
          id: string
          product_id: string | null
          product_name: string
          quantity: number
          sale_id: string
          total: number | null
          unit_price: number
        }
        Insert: {
          id?: string
          product_id?: string | null
          product_name: string
          quantity: number
          sale_id: string
          total?: number | null
          unit_price: number
        }
        Update: {
          id?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          sale_id?: string
          total?: number | null
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "sale_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_items_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
        ]
      }
      sales: {
        Row: {
          cancel_reason: string | null
          cancelled_at: string | null
          client_ref: string | null
          corrects_sale_id: string | null
          created_at: string
          customer_id: string | null
          id: string
          notes: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          sale_no: number
          sold_at: string
          total: number
        }
        Insert: {
          cancel_reason?: string | null
          cancelled_at?: string | null
          client_ref?: string | null
          corrects_sale_id?: string | null
          created_at?: string
          customer_id?: string | null
          id?: string
          notes?: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          sale_no?: never
          sold_at?: string
          total?: number
        }
        Update: {
          cancel_reason?: string | null
          cancelled_at?: string | null
          client_ref?: string | null
          corrects_sale_id?: string | null
          created_at?: string
          customer_id?: string | null
          id?: string
          notes?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"]
          sale_no?: never
          sold_at?: string
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "sales_corrects_sale_id_fkey"
            columns: ["corrects_sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      cancel_sale: {
        Args: { _reason: string; _sale_id: string }
        Returns: undefined
      }
      correct_sale: {
        Args: {
          _client_ref: string
          _customer_id: string
          _items: Json
          _notes: string
          _payment_method: Database["public"]["Enums"]["payment_method"]
          _sale_id: string
          _sold_at: string
        }
        Returns: string
      }
      create_loan: {
        Args: {
          _client_ref: string
          _customer_id: string
          _due_date: string
          _notes: string
          _product_id: string
          _signature: string
        }
        Returns: string
      }
      decide_repair_request: {
        Args: { _decision: string; _note?: string; _request_id: string }
        Returns: string
      }
      get_my_data: { Args: never; Returns: Json }
      get_statistics: { Args: never; Returns: Json }
      has_access: { Args: never; Returns: boolean }
      is_admin: { Args: never; Returns: boolean }
      is_owner: { Args: never; Returns: boolean }
      issue_deposit: {
        Args: {
          _amount: number
          _client_ref: string
          _customer_id: string
          _notes: string
          _product_id: string
        }
        Returns: string
      }
      record_sale: {
        Args: {
          _client_ref: string
          _customer_id: string
          _items: Json
          _notes: string
          _payment_method: Database["public"]["Enums"]["payment_method"]
          _sold_at: string
        }
        Returns: string
      }
      refund_deposit: { Args: { _deposit_id: string }; Returns: undefined }
      return_deposit: { Args: { _deposit_id: string }; Returns: undefined }
      return_loan: { Args: { _loan_id: string }; Returns: undefined }
      submit_repair_request: {
        Args: {
          _device: string
          _email: string
          _first_name: string
          _issue: string
          _last_name: string
          _model: string
          _phone: string
          _privacy_accepted: boolean
          _signature_data: string
        }
        Returns: string
      }
    }
    Enums: {
      deposit_status: "aktiv" | "zurueckgegeben" | "abgeschlossen"
      loan_status: "ausgeliehen" | "zurueckgegeben"
      payment_method: "bar" | "karte" | "ueberweisung" | "sonstige"
      product_type: "verkauf" | "pfand" | "leih"
      repair_status:
        | "neu"
        | "in_bearbeitung"
        | "wartet_teile"
        | "fertig"
        | "abgeholt"
        | "storniert"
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
      deposit_status: ["aktiv", "zurueckgegeben", "abgeschlossen"],
      loan_status: ["ausgeliehen", "zurueckgegeben"],
      payment_method: ["bar", "karte", "ueberweisung", "sonstige"],
      product_type: ["verkauf", "pfand", "leih"],
      repair_status: [
        "neu",
        "in_bearbeitung",
        "wartet_teile",
        "fertig",
        "abgeholt",
        "storniert",
      ],
    },
  },
} as const
