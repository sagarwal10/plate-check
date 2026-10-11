CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT '',
  avatar_path text NOT NULL DEFAULT '',
  default_goal text NOT NULL DEFAULT 'none' CHECK (default_goal IN ('none','calories','protein','fiber')),
  daily_calories integer CHECK (daily_calories IS NULL OR daily_calories BETWEEN 500 AND 10000),
  daily_protein integer CHECK (daily_protein IS NULL OR daily_protein BETWEEN 0 AND 500),
  daily_fiber integer CHECK (daily_fiber IS NULL OR daily_fiber BETWEEN 0 AND 200),
  diets text[] NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles: signed-in read" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "profiles: own insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles: own update" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE TABLE public.follows (
  follower_id uuid NOT NULL DEFAULT auth.uid(),
  followee_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, followee_id),
  CHECK (follower_id <> followee_id)
);
GRANT SELECT, INSERT, DELETE ON public.follows TO authenticated;
GRANT ALL ON public.follows TO service_role;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
CREATE POLICY "follows: signed-in read" ON public.follows FOR SELECT TO authenticated USING (true);
CREATE POLICY "follows: own add" ON public.follows FOR INSERT TO authenticated WITH CHECK (auth.uid() = follower_id);
CREATE POLICY "follows: own remove" ON public.follows FOR DELETE TO authenticated USING (auth.uid() = follower_id);

CREATE POLICY "avatars: signed-in read" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'avatars');
CREATE POLICY "avatars: own upload" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "avatars: own update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "avatars: own delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);