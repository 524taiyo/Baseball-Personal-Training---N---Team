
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
            "body_photos": {
                  Row: {
                    "angle": Database["public"]['Enums']["photo_angle"],"created_at": string,"session_id": string,"storage_path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "angle": Database["public"]['Enums']["photo_angle"],"created_at"?: string,"session_id": string,"storage_path": string
                  }
                  Update: {
                    "angle"?: Database["public"]['Enums']["photo_angle"],"created_at"?: string,"session_id"?: string,"storage_path"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "body_photos_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "photo_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"coach_players": {
                  Row: {
                    "areas": (Database["public"]['Enums']["menu_area"])[],"coach_id": string,"player_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "areas"?: (Database["public"]['Enums']["menu_area"])[],"coach_id": string,"player_id": string
                  }
                  Update: {
                    "areas"?: (Database["public"]['Enums']["menu_area"])[],"coach_id"?: string,"player_id"?: string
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
                },"line_links": {
                  Row: {
                    "created_at": string,"line_user_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"line_user_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"line_user_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "line_links_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"messages": {
                  Row: {
                    "body": string,"coach_id": string,"created_at": string,"from_coach": boolean,"id": string,"player_id": string,"read_at": string | null,"sender_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"coach_id": string,"created_at"?: string,"from_coach": boolean,"id"?: string,"player_id": string,"read_at"?: string | null,"sender_id"?: string | null
                  }
                  Update: {
                    "body"?: string,"coach_id"?: string,"created_at"?: string,"from_coach"?: boolean,"id"?: string,"player_id"?: string,"read_at"?: string | null,"sender_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "messages_coach_id_fkey"
      columns: ["coach_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notices": {
                  Row: {
                    "body": string,"created_at": string,"id": string,"player_id": string,"read_at": string | null,"title": string,"url": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"id"?: string,"player_id": string,"read_at"?: string | null,"title": string,"url": string,"user_id": string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"id"?: string,"player_id"?: string,"read_at"?: string | null,"title"?: string,"url"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notices_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notices_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"photo_consents": {
                  Row: {
                    "agreed_at": string,"agreed_by": string | null,"id": string,"player_id": string,"version": number,"withdrawn_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "agreed_at"?: string,"agreed_by"?: string | null,"id"?: string,"player_id": string,"version": number,"withdrawn_at"?: string | null
                  }
                  Update: {
                    "agreed_at"?: string,"agreed_by"?: string | null,"id"?: string,"player_id"?: string,"version"?: number,"withdrawn_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "photo_consents_agreed_by_fkey"
      columns: ["agreed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "photo_consents_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    }
                  ]
                },"photo_sessions": {
                  Row: {
                    "created_at": string,"evaluated_at": string | null,"evaluated_by": string | null,"evaluation": string | null,"id": string,"player_id": string,"taken_on": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"evaluated_at"?: string | null,"evaluated_by"?: string | null,"evaluation"?: string | null,"id"?: string,"player_id": string,"taken_on": string
                  }
                  Update: {
                    "created_at"?: string,"evaluated_at"?: string | null,"evaluated_by"?: string | null,"evaluation"?: string | null,"id"?: string,"player_id"?: string,"taken_on"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "photo_sessions_evaluated_by_fkey"
      columns: ["evaluated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "photo_sessions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    }
                  ]
                },"player_consents": {
                  Row: {
                    "agreed_at": string,"agreed_by": string | null,"player_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "agreed_at"?: string,"agreed_by"?: string | null,"player_id": string,"version": number
                  }
                  Update: {
                    "agreed_at"?: string,"agreed_by"?: string | null,"player_id"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_consents_agreed_by_fkey"
      columns: ["agreed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_consents_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    }
                  ]
                },"player_issue_tags": {
                  Row: {
                    "issue_id": string,"tag_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "issue_id": string,"tag_id": string
                  }
                  Update: {
                    "issue_id"?: string,"tag_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_issue_tags_issue_id_fkey"
      columns: ["issue_id"]
isOneToOne: false
      referencedRelation: "player_issues"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_issue_tags_tag_id_fkey"
      columns: ["tag_id"]
isOneToOne: false
      referencedRelation: "tags"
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
                },"player_measurements": {
                  Row: {
                    "current_speed_kmh": number,"measured_on": string,"player_id": string,"weight_kg": number
                  }
                  ComputedFields: never
                  Insert: {
                    "current_speed_kmh": number,"measured_on": string,"player_id": string,"weight_kg": number
                  }
                  Update: {
                    "current_speed_kmh"?: number,"measured_on"?: string,"player_id"?: string,"weight_kg"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_measurements_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    }
                  ]
                },"players": {
                  Row: {
                    "bats": Database["public"]['Enums']["batting_side"] | null,"created_at": string,"current_speed_kmh": number | null,"ended_at": string | null,"height_cm": number | null,"id": string,"injury_notes": string,"name": string,"positions": (string)[] | null,"target_speed_kmh": number | null,"throws": Database["public"]['Enums']["throwing_hand"] | null,"updated_at": string,"weight_kg": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "bats"?: Database["public"]['Enums']["batting_side"] | null,"created_at"?: string,"current_speed_kmh"?: number | null,"ended_at"?: string | null,"height_cm"?: number | null,"id"?: string,"injury_notes"?: string,"name": string,"positions"?: (string)[] | null,"target_speed_kmh"?: number | null,"throws"?: Database["public"]['Enums']["throwing_hand"] | null,"updated_at"?: string,"weight_kg"?: number | null
                  }
                  Update: {
                    "bats"?: Database["public"]['Enums']["batting_side"] | null,"created_at"?: string,"current_speed_kmh"?: number | null,"ended_at"?: string | null,"height_cm"?: number | null,"id"?: string,"injury_notes"?: string,"name"?: string,"positions"?: (string)[] | null,"target_speed_kmh"?: number | null,"throws"?: Database["public"]['Enums']["throwing_hand"] | null,"updated_at"?: string,"weight_kg"?: number | null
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
                },"push_devices": {
                  Row: {
                    "auth": string,"created_at": string,"endpoint": string,"id": string,"p256dh": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auth": string,"created_at"?: string,"endpoint": string,"id"?: string,"p256dh": string,"user_id": string
                  }
                  Update: {
                    "auth"?: string,"created_at"?: string,"endpoint"?: string,"id"?: string,"p256dh"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_devices_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"push_keys": {
                  Row: {
                    "id": boolean,"private_key": string,"public_key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: boolean,"private_key": string,"public_key": string
                  }
                  Update: {
                    "id"?: boolean,"private_key"?: string,"public_key"?: string
                  }
                  Relationships: [
                    
                  ]
                },"tags": {
                  Row: {
                    "created_at": string,"created_by": string | null,"id": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"name": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tags_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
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
                },"training_menu_tags": {
                  Row: {
                    "menu_id": string,"tag_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "menu_id": string,"tag_id": string
                  }
                  Update: {
                    "menu_id"?: string,"tag_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "training_menu_tags_menu_id_fkey"
      columns: ["menu_id"]
isOneToOne: false
      referencedRelation: "training_menus"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "training_menu_tags_tag_id_fkey"
      columns: ["tag_id"]
isOneToOne: false
      referencedRelation: "tags"
      referencedColumns: ["id"]
    }
                  ]
                },"training_menus": {
                  Row: {
                    "archived_at": string | null,"areas": (Database["public"]['Enums']["menu_area"])[],"category": Database["public"]['Enums']["menu_category"] | null,"created_at": string,"created_by": string | null,"end_seconds": number | null,"id": string,"instructions": (string)[],"name": string,"purpose": string,"start_seconds": number | null,"updated_at": string,"video_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"areas": (Database["public"]['Enums']["menu_area"])[],"category"?: Database["public"]['Enums']["menu_category"] | null,"created_at"?: string,"created_by"?: string | null,"end_seconds"?: number | null,"id"?: string,"instructions": (string)[],"name": string,"purpose": string,"start_seconds"?: number | null,"updated_at"?: string,"video_id"?: string | null
                  }
                  Update: {
                    "archived_at"?: string | null,"areas"?: (Database["public"]['Enums']["menu_area"])[],"category"?: Database["public"]['Enums']["menu_category"] | null,"created_at"?: string,"created_by"?: string | null,"end_seconds"?: number | null,"id"?: string,"instructions"?: (string)[],"name"?: string,"purpose"?: string,"start_seconds"?: number | null,"updated_at"?: string,"video_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "training_menus_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "training_menus_video_id_fkey"
      columns: ["video_id"]
isOneToOne: false
      referencedRelation: "videos"
      referencedColumns: ["id"]
    }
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
                },"video_submissions": {
                  Row: {
                    "created_at": string,"feedback": string | null,"feedback_at": string | null,"feedback_by": string | null,"feedback_read_at": string | null,"id": string,"menu_id": string,"player_id": string,"storage_path": string | null,"submitted_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"feedback"?: string | null,"feedback_at"?: string | null,"feedback_by"?: string | null,"feedback_read_at"?: string | null,"id"?: string,"menu_id": string,"player_id": string,"storage_path"?: string | null,"submitted_by"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"feedback"?: string | null,"feedback_at"?: string | null,"feedback_by"?: string | null,"feedback_read_at"?: string | null,"id"?: string,"menu_id"?: string,"player_id"?: string,"storage_path"?: string | null,"submitted_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "video_submissions_feedback_by_fkey"
      columns: ["feedback_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "video_submissions_menu_id_fkey"
      columns: ["menu_id"]
isOneToOne: false
      referencedRelation: "training_menus"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "video_submissions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "video_submissions_submitted_by_fkey"
      columns: ["submitted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"videos": {
                  Row: {
                    "created_at": string,"created_by": string | null,"external_id": string,"id": string,"provider": Database["public"]['Enums']["video_provider"],"source": Database["public"]['Enums']["video_source"],"terms_confirmed": boolean,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"external_id": string,"id"?: string,"provider": Database["public"]['Enums']["video_provider"],"source": Database["public"]['Enums']["video_source"],"terms_confirmed"?: boolean,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"external_id"?: string,"id"?: string,"provider"?: Database["public"]['Enums']["video_provider"],"source"?: Database["public"]['Enums']["video_source"],"terms_confirmed"?: boolean,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "videos_created_by_fkey"
      columns: ["created_by"]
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
{ Args: { "p_areas"?: (Database["public"]['Enums']["menu_area"])[],"p_coach_id"?: string,"p_name": string }; Returns: string
                           },
"delete_player":
{ Args: { "p_player_id": string }; Returns: undefined
                           },
"delete_session_photos":
{ Args: { "p_session_id": string }; Returns: undefined
                           },
"delete_submission":
{ Args: { "p_submission_id": string }; Returns: undefined
                           },
"end_coaching":
{ Args: { "p_player_id": string }; Returns: undefined
                           },
"ensure_push_keys":
{ Args: { "p_private_key": string,"p_public_key": string }; Returns: {
              "id": boolean,
"private_key": string,
"public_key": string
            }
                          SetofOptions: {
        from: "*"
        to: "push_keys"
        isOneToOne: true
        isSetofReturn: false
      } },
"give_photo_consent":
{ Args: { "p_player_id": string,"p_version": number }; Returns: undefined
                           },
"give_player_consent":
{ Args: { "p_player_id": string,"p_version": number }; Returns: undefined
                           },
"mark_feedback_read":
{ Args: { "p_submission_ids": (string)[] }; Returns: undefined
                           },
"mark_messages_read":
{ Args: { "p_coach_id": string,"p_player_id": string,"p_until": string }; Returns: undefined
                           },
"mark_notices_read":
{ Args: { "p_ids": (string)[] }; Returns: undefined
                           },
"message_threads":
{ Args: { "p_player_id": string }; Returns: {
              "coach_id": string,"coach_name": string,"last_at": string,"unread_from_coach": number
            }[]
                           },
"player_files_remain":
{ Args: { "p_player_id": string }; Returns: boolean
                           },
"record_measurement":
{ Args: { "p_player_id": string,"p_speed": number,"p_weight": number }; Returns: undefined
                           },
"remove_player_coach":
{ Args: { "p_coach_id": string,"p_player_id": string }; Returns: undefined
                           },
"resume_coaching":
{ Args: { "p_player_id": string }; Returns: undefined
                           },
"save_evaluation":
{ Args: { "p_evaluation": string,"p_session_id": string }; Returns: undefined
                           },
"save_feedback":
{ Args: { "p_feedback": string,"p_submission_id": string }; Returns: undefined
                           },
"save_issue":
{ Args: { "p_category": Database["public"]['Enums']["menu_category"],"p_description": string,"p_issue_id"?: string,"p_player_id": string,"p_tag_ids": (string)[] }; Returns: string
                           },
"save_menu":
{ Args: { "p_areas": (Database["public"]['Enums']["menu_area"])[],"p_end_seconds"?: number,"p_instructions": (string)[],"p_menu_id"?: string,"p_name": string,"p_purpose": string,"p_start_seconds"?: number,"p_tag_ids": (string)[],"p_video_id"?: string }; Returns: string
                           },
"save_photo":
{ Args: { "p_angle": Database["public"]['Enums']["photo_angle"],"p_path": string,"p_taken_on": string }; Returns: string
                           },
"send_message":
{ Args: { "p_body": string,"p_coach_id": string,"p_player_id": string }; Returns: undefined
                           },
"set_player_coach":
{ Args: { "p_areas": (Database["public"]['Enums']["menu_area"])[],"p_coach_id": string,"p_player_id": string }; Returns: undefined
                           },
"stop_player":
{ Args: { "p_player_id": string }; Returns: undefined
                           },
"submit_video":
{ Args: { "p_path": string }; Returns: string
                           },
"use_ai_search":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"use_voice_input":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"withdraw_photo_consent":
{ Args: { "p_player_id": string }; Returns: undefined
                           }
          }
          Enums: {
            "app_role": "admin"|"coach"|"guardian","batting_side": "right"|"left"|"both","invitation_kind": "owner"|"coach"|"guardian"|"password_reset","menu_area": "pitching"|"conditioning"|"batting"|"fielding","menu_category": "technical"|"physical","photo_angle": "front"|"side"|"back","throwing_hand": "right"|"left","video_provider": "youtube"|"instagram"|"x","video_source": "own"|"other"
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
            "app_role": ["admin", "coach", "guardian"],"batting_side": ["right", "left", "both"],"invitation_kind": ["owner", "coach", "guardian", "password_reset"],"menu_area": ["pitching", "conditioning", "batting", "fielding"],"menu_category": ["technical", "physical"],"photo_angle": ["front", "side", "back"],"throwing_hand": ["right", "left"],"video_provider": ["youtube", "instagram", "x"],"video_source": ["own", "other"]
          }
        }
} as const
