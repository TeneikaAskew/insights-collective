# Google AI Essentials seed — audit and rollback

Seeded 2026-12-14 into the hosted database as unpublished drafts (`published=false`, `status='draft'`, `instructor_id=NULL`, so only admins and assigned instructors can read them).
Source: `bun scripts/emit-guided-course-seed.ts course4|hbcu|authored`. Preflight found 0 rows with ids `a1e55000-%`; the Game Lab (`a17e0000-…0045`) was not touched.

Inserted rows (all ids start `a1e55000-0000-4000-8000-`):
- 6 courses: `…c1`, `…c2`, `…c3`, `…c4`, `…c5`, `…b2` (HBCU)
- 6 modules and 37 page content items, all under those course ids

Rollback (removes only these rows):
```sql
delete from content_items where course_id::text like 'a1e55000-0000-4000-8000-%';
delete from modules where course_id::text like 'a1e55000-0000-4000-8000-%';
delete from courses where id::text like 'a1e55000-0000-4000-8000-%';
```

## Readback and preview check (2026-12-14)
- Database: 6 courses, 6 modules, 37 lessons, all `published=false`; Game Lab still 5 published lessons.
- Admin account: `/admin/courses` lists all six drafts; `/courses/<id>/learn` opens every lesson (desktop and 390px), 33 slide images load, 4 lessons show the known "source asset needed" slot.
- Not tested: saving a checkpoint and reading it back; a student account cannot see these drafts until they are published.
