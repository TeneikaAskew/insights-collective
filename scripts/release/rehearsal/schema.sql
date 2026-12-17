-- ABOUTME: Minimal local copy of the tables, columns and helpers the activation, rollback and seed SQL read or write.
-- ABOUTME: For the disposable loopback rehearsal only; column names and types follow the hosted catalog readback.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN CREATE ROLE service_role; END IF;
END $$;
CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.role', true), '') $$;
CREATE TYPE public.content_item_type AS ENUM ('page', 'assignment', 'quiz', 'discussion', 'external_url', 'external_tool');
CREATE TABLE public.courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), title text NOT NULL, description text, category text, level text,
  instructor_id uuid, published boolean DEFAULT false, status text DEFAULT 'draft', enrollment_status text,
  duration integer, tags text[], difficulty_level text, estimated_hours numeric, settings jsonb,
  created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now());
CREATE TABLE public.modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), course_id uuid REFERENCES public.courses(id), title text NOT NULL,
  description text NOT NULL, week integer NOT NULL, position integer NOT NULL, published boolean DEFAULT false,
  requirements jsonb, completion_requirements jsonb, prerequisite_module_ids uuid[], publish_final_grade boolean,
  created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now());
CREATE TABLE public.content_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), course_id uuid NOT NULL REFERENCES public.courses(id),
  module_id uuid REFERENCES public.modules(id), type public.content_item_type NOT NULL, title text NOT NULL,
  content text, position integer NOT NULL, published boolean DEFAULT false, settings jsonb, created_by uuid,
  created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now());
CREATE FUNCTION public.update_updated_at_column() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN NEW.updated_at = clock_timestamp(); RETURN NEW; END $$;
CREATE TRIGGER update_content_items_updated_at BEFORE UPDATE ON public.content_items FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TABLE public.course_instructors (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), course_id uuid REFERENCES public.courses(id), user_id uuid, role text DEFAULT 'instructor', created_at timestamptz DEFAULT now());
CREATE TABLE public.course_assignments (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), course_id uuid, user_id uuid, role text, created_at timestamptz DEFAULT now());
CREATE TABLE public.enrollments (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid, course_id uuid REFERENCES public.courses(id), enrolled_at timestamptz DEFAULT now(), completion_status integer DEFAULT 0, calendar_feed_token uuid NOT NULL DEFAULT gen_random_uuid());
CREATE TABLE public.content_item_progressions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, content_item_id uuid NOT NULL, workflow_state text DEFAULT 'unread', created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now());
CREATE TABLE public.module_progressions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, module_id uuid NOT NULL, workflow_state text DEFAULT 'locked', current_position integer, completed_at timestamptz, created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now());
CREATE TABLE public.audit_logs (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid, action text NOT NULL, table_name text NOT NULL, record_id uuid, old_values jsonb, new_values jsonb, ip_address inet, user_agent text, created_at timestamptz DEFAULT now());
CREATE FUNCTION public.has_admin_access(p uuid) RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT false $$;
CREATE FUNCTION public.is_course_instructor(p_user uuid, p_course uuid) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT EXISTS (SELECT 1 FROM public.courses c WHERE c.id = p_course AND c.instructor_id = p_user)
      OR EXISTS (SELECT 1 FROM public.course_assignments a WHERE a.course_id = p_course AND a.user_id = p_user) $$;
