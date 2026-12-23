UPDATE public.content_items
SET settings = jsonb_set(settings, '{guidedLesson,stage,toolUrl}', '"/portfolio-explorer"'::jsonb, false),
    updated_at = now()
WHERE id = 'a17e0000-0000-4000-8000-000000000105'::uuid
  AND course_id = 'a17e0000-0000-4000-8000-000000000045'::uuid
  AND settings->'guidedLesson'->'stage'->>'id' = 'showcase';