-- ============================================================
-- PET — Plan, Execute & Track — Supabase Database Schema
-- Run this in your Supabase SQL Editor
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── profiles ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email         TEXT,
  full_name     TEXT,
  avatar_url    TEXT,
  github_username TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.raw_user_meta_data ->> 'avatar_url'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ─── coding_problems ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.coding_problems (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  url         TEXT,
  platform    TEXT DEFAULT 'LeetCode',
  difficulty  TEXT CHECK (difficulty IN ('Easy', 'Medium', 'Hard')) DEFAULT 'Medium',
  status      TEXT CHECK (status IN ('Solved', 'Unsolved', 'Revise')) DEFAULT 'Unsolved',
  tags        TEXT[] DEFAULT '{}',
  solution    TEXT,
  notes       TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ─── courses ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.courses (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title             TEXT NOT NULL,
  platform          TEXT,
  total_modules     INTEGER DEFAULT 0,
  completed_modules INTEGER DEFAULT 0,
  total_hours       NUMERIC(6,2),
  deadline          DATE,
  description       TEXT,
  url               TEXT,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

-- Course deadlines (sub-deadlines per module)
CREATE TABLE IF NOT EXISTS public.course_deadlines (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  course_id  UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title      TEXT NOT NULL,
  due_date   DATE NOT NULL,
  completed  BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── projects ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.projects (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id          UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title            TEXT NOT NULL,
  description      TEXT,
  repo_url         TEXT,
  live_url         TEXT,
  tech_stack       TEXT[] DEFAULT '{}',
  status           TEXT CHECK (status IN ('Planning', 'Active', 'Paused', 'Completed')) DEFAULT 'Active',
  is_github_linked BOOLEAN DEFAULT FALSE,
  github_repo_name TEXT,
  notes            TEXT,
  progress         INTEGER DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

-- ─── project_tasks ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.project_tasks (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id  UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  status      TEXT CHECK (status IN ('Todo', 'In Progress', 'Done')) DEFAULT 'Todo',
  notes       TEXT,
  priority    TEXT CHECK (priority IN ('Low', 'Medium', 'High')) DEFAULT 'Medium',
  position    INTEGER DEFAULT 0,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ─── roadmaps ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.roadmaps (
  id                 UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id            UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title              TEXT NOT NULL,
  source_url         TEXT,
  raw_content        TEXT,
  generated_schedule JSONB DEFAULT '[]',
  progress           INTEGER DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  hours_per_day      NUMERIC(4,1) DEFAULT 2.0,
  created_at         TIMESTAMPTZ DEFAULT NOW(),
  updated_at         TIMESTAMPTZ DEFAULT NOW()
);

-- Roadmap node completions
CREATE TABLE IF NOT EXISTS public.roadmap_nodes (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  roadmap_id  UUID NOT NULL REFERENCES public.roadmaps(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  node_id     TEXT NOT NULL,
  completed   BOOLEAN DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  UNIQUE (roadmap_id, node_id)
);

-- ─── Row Level Security ───────────────────────────────────────
ALTER TABLE public.profiles          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coding_problems   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_deadlines  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_tasks     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roadmaps          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roadmap_nodes     ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY "Users can view own profile"   ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Coding Problems
CREATE POLICY "Users can CRUD own problems" ON public.coding_problems FOR ALL USING (auth.uid() = user_id);

-- Courses
CREATE POLICY "Users can CRUD own courses"   ON public.courses          FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can CRUD own deadlines" ON public.course_deadlines FOR ALL USING (auth.uid() = user_id);

-- Projects
CREATE POLICY "Users can CRUD own projects" ON public.projects      FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can CRUD own tasks"    ON public.project_tasks FOR ALL USING (auth.uid() = user_id);

-- Roadmaps
CREATE POLICY "Users can CRUD own roadmaps" ON public.roadmaps      FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can CRUD own nodes"    ON public.roadmap_nodes FOR ALL USING (auth.uid() = user_id);

-- ─── Indexes ─────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_problems_user_id  ON public.coding_problems(user_id);
CREATE INDEX IF NOT EXISTS idx_problems_status   ON public.coding_problems(status);
CREATE INDEX IF NOT EXISTS idx_courses_user_id   ON public.courses(user_id);
CREATE INDEX IF NOT EXISTS idx_projects_user_id  ON public.projects(user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_project_id  ON public.project_tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_roadmaps_user_id  ON public.roadmaps(user_id);
