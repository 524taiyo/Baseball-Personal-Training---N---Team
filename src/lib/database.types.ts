
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "coach_players": {
                  Row: {
                    "coach_id": string,"player_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "coach_id": string,"player_id": string
                  }
                  Update: {
                    "coach_id"?: string,"player_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "coach_players_coach_id_fkey"
      columns: ["coach_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "coach_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    }
                  ]
                },"guardian_players": {
                  Row: {
                    "guardian_id": string,"player_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "guardian_id": string,"player_id": string
                  }
                  Update: {
                    "guardian_id"?: string,"player_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "guardian_players_guardian_id_fkey"
      columns: ["guardian_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "guardian_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    }
                  ]
                },"invitations": {
                  Row: {
                    "created_at": string,"created_by": string | null,"expires_at": string,"id": string,"kind": Database["public"]['Enums']["invitation_kind"],"player_id": string | null,"target_user_id": string | null,"token_hash": string,"used_at": string | null,"used_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"expires_at": string,"id"?: string,"kind": Database["public"]['Enums']["invitation_kind"],"player_id"?: string | null,"target_user_id"?: string | null,"token_hash": string,"used_at"?: string | null,"used_by"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"expires_at"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["invitation_kind"],"player_id"?: string | null,"target_user_id"?: string | null,"token_hash"?: string,"used_at"?: string | null,"used_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "invitations_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invitations_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invitations_target_user_id_fkey"
      columns: ["target_user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invitations_used_by_fkey"
      columns: ["used_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"player_issues": {
                  Row: {
                    "category": Database["public"]['Enums']["menu_category"],"created_at": string,"description": string,"id": string,"player_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category": Database["public"]['Enums']["menu_category"],"created_at"?: string,"description": string,"id"?: string,"player_id": string
                  }
                  Update: {
                    "category"?: Database["public"]['Enums']["menu_category"],"created_at"?: string,"description"?: string,"id"?: string,"player_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_issues_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    }
                  ]
                },"players": {
                  Row: {
                    "bats": Database["public"]['Enums']["batting_side"],"created_at": string,"current_speed_kmh": number,"height_cm": number,"id": string,"injury_notes": string,"name": string,"positions": (string)[],"target_speed_kmh": number,"throws": Database["public"]['Enums']["throwing_hand"],"updated_at": string,"weight_kg": number
                  }
                  ComputedFields: never
                  Insert: {
                    "bats": Database["public"]['Enums']["batting_side"],"created_at"?: string,"current_speed_kmh": number,"height_cm": number,"id"?: string,"injury_notes"?: string,"name": string,"positions": (string)[],"target_speed_kmh": number,"throws": Database["public"]['Enums']["throwing_hand"],"updated_at"?: string,"weight_kg": number
                  }
                  Update: {
                    "bats"?: Database["public"]['Enums']["batting_side"],"created_at"?: string,"current_speed_kmh"?: number,"height_cm"?: number,"id"?: string,"injury_notes"?: string,"name"?: string,"positions"?: (string)[],"target_speed_kmh"?: number,"throws"?: Database["public"]['Enums']["throwing_hand"],"updated_at"?: string,"weight_kg"?: number
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"display_name": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"display_name": string,"id": string
                  }
                  Update: {
                    "created_at"?: string,"display_name"?: string,"id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"training_assignment_items": {
                  Row: {
                    "assignment_id": string,"id": string,"menu_id": string,"position": number
                  }
                  ComputedFields: never
                  Insert: {
                    "assignment_id": string,"id"?: string,"menu_id": string,"position": number
                  }
                  Update: {
                    "assignment_id"?: string,"id"?: string,"menu_id"?: string,"position"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "training_assignment_items_assignment_id_fkey"
      columns: ["assignment_id"]
isOneToOne: false
      referencedRelation: "training_assignments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "training_assignment_items_menu_id_fkey"
      columns: ["menu_id"]
isOneToOne: false
      referencedRelation: "training_menus"
      referencedColumns: ["id"]
    }
                  ]
                },"training_assignments": {
                  Row: {
                    "canceled_at": string | null,"coach_id": string | null,"comment": string,"created_at": string,"end_date": string,"id": string,"player_id": string,"start_date": string
                  }
                  ComputedFields: never
                  Insert: {
                    "canceled_at"?: string | null,"coach_id"?: string | null,"comment"?: string,"created_at"?: string,"end_date": string,"id"?: string,"player_id": string,"start_date": string
                  }
                  Update: {
                    "canceled_at"?: string | null,"coach_id"?: string | null,"comment"?: string,"created_at"?: string,"end_date"?: string,"id"?: string,"player_id"?: string,"start_date"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "training_assignments_coach_id_fkey"
      columns: ["coach_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "training_assignments_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    }
                  ]
                },"training_menus": {
                  Row: {
                    "category": Database["public"]['Enums']["menu_category"],"created_at": string,"id": string,"instructions": (string)[],"name": string,"purpose": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category": Database["public"]['Enums']["menu_category"],"created_at"?: string,"id"?: string,"instructions": (string)[],"name": string,"purpose": string,"updated_at"?: string
                  }
                  Update: {
                    "category"?: Database["public"]['Enums']["menu_category"],"created_at"?: string,"id"?: string,"instructions"?: (string)[],"name"?: string,"purpose"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"user_roles": {
                  Row: {
                    "role": Database["public"]['Enums']["app_role"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "role": Database["public"]['Enums']["app_role"],"user_id": string
                  }
                  Update: {
                    "role"?: Database["public"]['Enums']["app_role"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_roles_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "accept_invitation":
{ Args: { "p_display_name"?: string,"p_token_hash": string,"p_user_id": string }; Returns: Database["public"]['Enums']["invitation_kind"]
                           },
"consume_password_reset":
{ Args: { "p_token_hash": string }; Returns: string
                           },
"create_assignment":
{ Args: { "p_comment": string,"p_menu_ids": (string)[],"p_player_id": string,"p_start_date": string,"p_weeks": number }; Returns: string
                           },
"create_invitation":
{ Args: { "p_kind": Database["public"]['Enums']["invitation_kind"],"p_player_id"?: string,"p_target_user_id"?: string,"p_token_hash": string }; Returns: string
                           },
"create_player":
{ Args: { "p_bats": Database["public"]['Enums']["batting_side"],"p_current_speed_kmh": number,"p_height_cm": number,"p_injury_notes": string,"p_name": string,"p_positions": (string)[],"p_target_speed_kmh": number,"p_throws": Database["public"]['Enums']["throwing_hand"],"p_weight_kg": number }; Returns: string
                           }
          }
          Enums: {
            "app_role": "admin"|"coach"|"guardian","batting_side": "right"|"left"|"both","invitation_kind": "owner"|"coach"|"guardian"|"password_reset","menu_category": "technical"|"physical","throwing_hand": "right"|"left"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "app_role": ["admin", "coach", "guardian"],"batting_side": ["right", "left", "both"],"invitation_kind": ["owner", "coach", "guardian", "password_reset"],"menu_category": ["technical", "physical"],"throwing_hand": ["right", "left"]
          }
        }
} as const
