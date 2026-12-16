// ABOUTME: Reads and compares revisions of separately authorized course-staff teaching notes.
// ABOUTME: Missing schema and denied access never fall back to learner-readable settings or device storage.
import { supabase } from '@/integrations/supabase/client';

export interface InstructorNotesDraft {
  teaching_notes: string;
  source_references: string;
  discussion_prompts: string;
  demo_steps: string;
  timing: string;
}
export interface InstructorNotesRow extends InstructorNotesDraft {
  course_id: string;
  lesson_id: string;
  revision: number;
}
export const EMPTY_INSTRUCTOR_NOTES: InstructorNotesDraft = {
  teaching_notes: '', source_references: '', discussion_prompts: '', demo_steps: '', timing: '',
};
export const INSTRUCTOR_NOTES_CONFLICT = 'Another instructor saved this lesson’s notes. Your draft is still here. Load the saved notes before editing again.';

function notesError(error: { code?: string; message?: string } | null): Error {
  if (error?.code === '40001') return new Error(INSTRUCTOR_NOTES_CONFLICT);
  if (['PGRST202', '42P01', '42883'].includes(error?.code ?? '')) {
    return new Error('Instructor notes are unavailable until the approved main-project setup is applied. Nothing is stored in learner content.');
  }
  if (error?.code === '42501') return new Error('Only this course’s assigned instructors and admins can access instructor notes.');
  return new Error('Could not confirm instructor notes. Your draft remains here; reload the saved version before retrying.');
}

// The generated types will include these RPCs only after the main-project migration.
// A saved answer is trusted only when it is for the lesson that was asked about and carries a usable revision;
// anything else would let a later save overwrite the wrong notes or skip the conflict check.
function confirmedRow(data: unknown, courseId: string, lessonId: string, minimumRevision: number): InstructorNotesRow {
  const row = data as InstructorNotesRow;
  const fields = Object.keys(EMPTY_INSTRUCTOR_NOTES) as (keyof InstructorNotesDraft)[];
  if (!row || typeof row !== 'object' || row.course_id !== courseId || row.lesson_id !== lessonId
    || !Number.isSafeInteger(row.revision) || row.revision < minimumRevision
    || fields.some((field) => typeof row[field] !== 'string')) {
    throw notesError(null);
  }
  return row;
}

const notesRpc = (name: string, args: Record<string, unknown>) => supabase.rpc(name as never, args as never);

export async function readInstructorNotes(courseId: string, lessonId: string): Promise<InstructorNotesRow> {
  const { data, error } = await notesRpc('read_lesson_instructor_notes', { p_course_id: courseId, p_lesson_id: lessonId });
  if (error || !data) throw notesError(error);
  return confirmedRow(data, courseId, lessonId, 0);
}

export async function saveInstructorNotes(courseId: string, lessonId: string, revision: number, draft: InstructorNotesDraft): Promise<InstructorNotesRow> {
  if (!Number.isSafeInteger(revision) || revision < 0) throw new Error('Reload the saved notes before saving.');
  if (Object.values(draft).some((value) => typeof value !== 'string' || value.length > 20000)) {
    throw new Error('Each instructor-notes field must be plain text of no more than 20,000 characters.');
  }
  const { data, error } = await notesRpc('save_lesson_instructor_notes', {
    p_course_id: courseId, p_lesson_id: lessonId, p_expected_revision: revision, p_notes: draft,
  });
  if (error || !data) throw notesError(error);
  return confirmedRow(data, courseId, lessonId, revision + 1);
}