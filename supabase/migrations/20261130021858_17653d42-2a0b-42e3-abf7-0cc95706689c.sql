DROP POLICY IF EXISTS "Authenticated users can create resources" ON public.resources;
CREATE POLICY "Authenticated users can create resources" ON public.resources FOR INSERT TO authenticated WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "Authenticated users can create tags" ON public.blog_tags;
CREATE POLICY "Authenticated users can create tags" ON public.blog_tags FOR INSERT TO authenticated
  WITH CHECK (public.has_admin_access(auth.uid()) OR public.has_role(auth.uid(), 'instructor'::public.app_role));

DROP POLICY IF EXISTS "Users can view their own quiz attempts" ON public.career_quiz_attempts;
CREATE POLICY "Users can view their own quiz attempts" ON public.career_quiz_attempts FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert their own quiz attempts" ON public.career_quiz_attempts;
CREATE POLICY "Users can insert their own quiz attempts" ON public.career_quiz_attempts FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "assistant_conversations_insert" ON public.assistant_conversations;
CREATE POLICY "assistant_conversations_insert" ON public.assistant_conversations FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "assistant_conversations_select" ON public.assistant_conversations;
CREATE POLICY "assistant_conversations_select" ON public.assistant_conversations FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Anyone can view module content" ON public.module_content;
DROP POLICY IF EXISTS "Everyone can view module content" ON public.module_content;
CREATE POLICY "Module viewers can view module content" ON public.module_content FOR SELECT
  USING (uploaded_by = auth.uid() OR public.can_access_module(auth.uid(), module_id));

DROP POLICY IF EXISTS "Anyone can view threads" ON public.threads;
CREATE POLICY "Signed-in users can view threads" ON public.threads FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.forums f WHERE f.id = threads.forum_id));

DROP POLICY IF EXISTS "Users can view discussion upvotes" ON public.content_discussion_upvotes;
CREATE POLICY "Users can view discussion upvotes" ON public.content_discussion_upvotes FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.content_discussions d WHERE d.id = content_discussion_upvotes.discussion_id));

DROP POLICY IF EXISTS "Authenticated users read lesson requirements" ON public.lesson_completion_requirements;
CREATE POLICY "Authenticated users read lesson requirements" ON public.lesson_completion_requirements FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.lessons l WHERE l.id = lesson_completion_requirements.lesson_id));

DROP POLICY IF EXISTS "Anyone can insert views" ON public.blog_post_views;
CREATE POLICY "Anyone can insert views" ON public.blog_post_views FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM public.blog_posts p WHERE p.id = blog_post_views.post_id));

DROP POLICY IF EXISTS "Authenticated users can upload blog media" ON storage.objects;
CREATE POLICY "Authenticated users can upload blog media" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'blog-media' AND owner_id = (SELECT auth.uid()::text));
DROP POLICY IF EXISTS "Allow authenticated users to upload project images" ON storage.objects;
CREATE POLICY "Allow authenticated users to upload project images" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'project-images' AND owner_id = (SELECT auth.uid()::text));
DROP POLICY IF EXISTS "Authenticated Users Upload Access" ON storage.objects;
CREATE POLICY "Authenticated Users Upload Access" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'blog-images' AND owner_id = (SELECT auth.uid()::text));