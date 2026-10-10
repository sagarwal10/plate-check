CREATE TABLE public.saved_recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL,
  text text NOT NULL,
  servings integer NOT NULL DEFAULT 4 CHECK (servings IN (1,2,4,6,8)),
  goal text NOT NULL DEFAULT 'none' CHECK (goal IN ('none','calories','protein','fiber')),
  overrides jsonb NOT NULL DEFAULT '{}'::jsonb,
  totals jsonb NOT NULL DEFAULT '{}'::jsonb,
  per_serving jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX saved_recipes_user_name_idx ON public.saved_recipes (user_id, lower(name));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.saved_recipes TO authenticated;
GRANT ALL ON public.saved_recipes TO service_role;
ALTER TABLE public.saved_recipes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own rows: read" ON public.saved_recipes FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own rows: add" ON public.saved_recipes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own rows: change" ON public.saved_recipes FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own rows: remove" ON public.saved_recipes FOR DELETE TO authenticated USING (auth.uid() = user_id);