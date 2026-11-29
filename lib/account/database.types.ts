// The public Data API exposes these RPCs. Profile tables stay in the private airwise schema.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: Record<never, never>;
    Views: Record<never, never>;
    Functions: {
      airwise_get_profile: { Args: Record<never, never>; Returns: Json };
      airwise_save_profile: {
        Args: { p_expected_revision: string | null; p_operation_id: string; p_profile: Json };
        Returns: Json;
      };
      airwise_delete_profile: { Args: { p_expected_revision: string }; Returns: boolean };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
