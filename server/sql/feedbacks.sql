-- Suggestions & feedback submitted from the app's Explore tab.
-- User name/mobile are copied at submit time so the admin list needs no join.
CREATE TABLE IF NOT EXISTS public.feedbacks (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id       text,
  user_name     text,
  mobile_number text,
  type          text NOT NULL DEFAULT 'suggestion'
                CHECK (type IN ('suggestion', 'feedback')),
  message       text NOT NULL,
  is_read       boolean NOT NULL DEFAULT false,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS feedbacks_created_at_idx
  ON public.feedbacks (created_at DESC);

-- The server talks to Supabase with the publishable (anon) key, so that role
-- needs access. Access control is enforced by the API (login + admin check);
-- the key only lives on the server, never in the mobile app.
ALTER TABLE public.feedbacks DISABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.feedbacks TO anon, authenticated;

-- Make the API see the new table immediately (fixes "schema cache" errors).
NOTIFY pgrst, 'reload schema';
