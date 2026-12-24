// Supabase MCP の generate_typescript_types で生成した型 (未使用の補助型は省略)
export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2";
  };
  public: {
    Tables: {
      tasks: {
        Row: {
          created_at: string;
          description: string;
          due_date: string | null;
          id: string;
          status: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string;
          due_date?: string | null;
          id?: string;
          status?: string;
          title: string;
        };
        Update: {
          created_at?: string;
          description?: string;
          due_date?: string | null;
          id?: string;
          status?: string;
          title?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
