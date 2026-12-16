-- ABOUTME: Main-project rollback proposal requiring a protected export before any notes are removed.
-- ABOUTME: Never execute this in the draft; prefer disabling RPC access while preserving notes.
BEGIN;
REVOKE EXECUTE ON FUNCTION public.save_lesson_instructor_notes(uuid, uuid, integer, jsonb) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.read_lesson_instructor_notes(uuid, uuid) FROM authenticated;
REVOKE SELECT ON public.lesson_instructor_notes FROM authenticated;
-- This reversible rollback holds notes in place; re-grant these exact privileges to restore the feature.
COMMIT;
-- A destructive uninstall is intentionally not supplied: retained notes require an approved private export first.