/* Cloud sync settings.
   Paste your Supabase project's URL and its anon (public) key here.
   Find both in Supabase: Project Settings → API (or the "Connect" button).
   The anon key is meant to be public: your data is protected by the
   row-level security rules in supabase-setup.sql, which let each signed-in
   person read and write only their own planner.
   Leave both empty to keep the planner local-only. */
window.PLANNER_CONFIG = {
  supabaseUrl: 'https://aknhcbnnornztlrlmzvc.supabase.co',
  supabaseAnonKey: 'sb_publishable_cY1sce8ACgiZUlbRT9q6jA_V9E-pwtU',
};
