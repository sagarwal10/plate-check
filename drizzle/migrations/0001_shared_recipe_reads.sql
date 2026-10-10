ALTER TABLE public.saved_recipes ADD COLUMN author_name text NOT NULL DEFAULT '';
DROP POLICY "own rows: read" ON public.saved_recipes;
CREATE POLICY "signed-in users: read all" ON public.saved_recipes FOR SELECT TO authenticated USING (true);