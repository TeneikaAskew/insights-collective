-- ABOUTME: Read-only readback that produces the exact-ID activation manifest rows for the six imported courses.
-- ABOUTME: Run it after any approved lesson sync, replace the manifest's "courses" with the result and re-emit the SQL.
--
-- It selects only; it changes nothing. The Game Lab is not matched by the id filter.
SELECT jsonb_pretty(jsonb_agg(x.course ORDER BY x.ord)) AS courses
FROM (
  SELECT k.ord,
         jsonb_build_object(
           'key', k.key, 'order', k.ord, 'courseId', c.id, 'title', c.title,
           'moduleId', m.id, 'moduleTitle', m.title,
           'lessons', (SELECT jsonb_agg(jsonb_build_object(
                         'id', ci.id, 'position', ci.position, 'title', ci.title,
                         'settingsMd5', md5(ci.settings::text),
                         'updatedAt', to_char(ci.updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'))
                         ORDER BY ci.position)
                       FROM public.content_items ci WHERE ci.course_id = c.id)) AS course
  FROM (VALUES
          ('a1e55000-0000-4000-8000-0000000000c1'::uuid, 'course-1', 1),
          ('a1e55000-0000-4000-8000-0000000000c2'::uuid, 'course-2', 2),
          ('a1e55000-0000-4000-8000-0000000000c3'::uuid, 'course-3', 3),
          ('a1e55000-0000-4000-8000-0000000000c5'::uuid, 'course-5', 4),
          ('a1e55000-0000-4000-8000-0000000000b2'::uuid, 'hbcu-horizons', 5),
          ('a1e55000-0000-4000-8000-0000000000c4'::uuid, 'course-4', 6)
       ) AS k(id, key, ord)
  JOIN public.courses c ON c.id = k.id
  JOIN public.modules m ON m.course_id = c.id
) x;
