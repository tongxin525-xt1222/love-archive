export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export interface Database {
  public: {
    Tables: {
      allowed_users: {
        Row: { id: string; email: string; role: 'owner' | 'partner'; created_at: string }
        Insert: { id?: string; email: string; role: 'owner' | 'partner'; created_at?: string }
        Update: { id?: string; email?: string; role?: 'owner' | 'partner'; created_at?: string }
        Relationships: []
      }
      app_settings: {
        Row: { singleton: boolean; relationship_start_date: string; timezone: string; updated_at: string }
        Insert: { singleton?: boolean; relationship_start_date: string; timezone?: string; updated_at?: string }
        Update: { singleton?: boolean; relationship_start_date?: string; timezone?: string; updated_at?: string }
        Relationships: []
      }
      day_records: {
        Row: {
          id: string
          record_date: string
          relationship_day: number
          title: string
          content: string
          weather: string | null
          location: string | null
          created_by: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          record_date: string
          relationship_day: number
          title?: string
          content?: string
          weather?: string | null
          location?: string | null
          created_by?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['day_records']['Insert']>
        Relationships: []
      }
      media_items: {
        Row: {
          id: string
          record_id: string
          media_type: 'image' | 'video'
          storage_path: string
          file_name: string
          mime_type: string
          file_size: number
          width: number | null
          height: number | null
          duration: number | null
          sort_order: number
          uploaded_by: string
          created_at: string
        }
        Insert: {
          id?: string
          record_id: string
          media_type: 'image' | 'video'
          storage_path: string
          file_name: string
          mime_type: string
          file_size: number
          width?: number | null
          height?: number | null
          duration?: number | null
          sort_order?: number
          uploaded_by?: string
          created_at?: string
        }
        Update: Partial<Database['public']['Tables']['media_items']['Insert']>
        Relationships: []
      }
      tags: {
        Row: { id: string; name: string; created_at: string }
        Insert: { id?: string; name: string; created_at?: string }
        Update: { id?: string; name?: string; created_at?: string }
        Relationships: []
      }
      record_tags: {
        Row: { record_id: string; tag_id: string; created_at: string }
        Insert: { record_id: string; tag_id: string; created_at?: string }
        Update: { record_id?: string; tag_id?: string; created_at?: string }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      is_allowed_user: { Args: Record<PropertyKey, never>; Returns: boolean }
      current_user_role: { Args: Record<PropertyKey, never>; Returns: 'owner' | 'partner' | null }
      relationship_day_for: { Args: { p_record_date: string }; Returns: number }
      create_day_record_with_tags: {
        Args: {
          p_record_date: string
          p_title: string
          p_content: string
          p_weather: string
          p_location: string
          p_tag_ids: string[]
          p_new_tag_names: string[]
        }
        Returns: Database['public']['Tables']['day_records']['Row']
      }
      update_day_record_with_tags: {
        Args: {
          p_record_id: string
          p_original_updated_at: string
          p_record_date: string
          p_title: string
          p_content: string
          p_weather: string
          p_location: string
          p_tag_ids: string[]
          p_new_tag_names: string[]
        }
        Returns: Database['public']['Tables']['day_records']['Row']
      }
      create_media_item: {
        Args: { p_record_id:string; p_media_type:string; p_storage_path:string; p_file_name:string; p_mime_type:string; p_file_size:number; p_width:number|null; p_height:number|null; p_duration:number|null; p_sort_order:number }
        Returns: Database['public']['Tables']['media_items']['Row']
      }
      reorder_media_items: { Args:{p_record_id:string;p_media_ids:string[]}; Returns:Database['public']['Tables']['media_items']['Row'][] }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
