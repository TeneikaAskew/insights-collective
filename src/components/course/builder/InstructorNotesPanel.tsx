// ABOUTME: Staff-only per-lesson teaching panel with plain-text editing and revision-safe saves.
// ABOUTME: Course/account changes clear drafts; errors never create public or local fallback copies.
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { readInstructorNotes, saveInstructorNotes, type InstructorNotesDraft, type InstructorNotesRow } from '@/services/instructorNotesService';

const FIELDS: { key: keyof InstructorNotesDraft; label: string; help: string }[] = [
  { key: 'teaching_notes', label: 'Teaching notes', help: 'Analogies, explanations and instructor reminders. Plain text only.' },
  { key: 'source_references', label: 'Source references', help: 'Source titles, slides and citation status. Keep private originals in protected authoring storage.' },
  { key: 'discussion_prompts', label: 'Discussion prompts', help: 'Questions for a group or an individual learner.' },
  { key: 'demo_steps', label: 'Demo and self-paced guidance', help: 'Suggested demo steps, alternatives and checks.' },
  { key: 'timing', label: 'Suggested timing', help: 'Time boxes and facilitation guidance.' },
];

export function InstructorNotesPanel({ courseId, lessonId }: { courseId: string; lessonId: string }) {
  const { user } = useAuth();
  if (!user) return <p role="alert">Sign in as an assigned course instructor or admin to view instructor notes.</p>;
  return <NotesEditor key={`${user.id}:${courseId}:${lessonId}`} accountId={user.id} courseId={courseId} lessonId={lessonId} />;
}

function NotesEditor({ accountId, courseId, lessonId }: { accountId: string; courseId: string; lessonId: string }) {
  const client = useQueryClient();
  const queryKey = ['lesson-instructor-notes', accountId, courseId, lessonId];
  const query = useQuery({ queryKey, queryFn: () => readInstructorNotes(courseId, lessonId), retry: false, staleTime: Infinity, gcTime: 0, refetchOnWindowFocus: false });
  const [baseline, setBaseline] = useState<InstructorNotesRow | null>(null);
  const [draft, setDraft] = useState<InstructorNotesDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (query.data && !baseline) {
      setBaseline(query.data);
      setDraft(Object.fromEntries(FIELDS.map(({ key }) => [key, query.data[key]])) as unknown as InstructorNotesDraft);
    }
  }, [query.data, baseline]);

  async function save() {
    if (!baseline || !draft || saving || error) return;
    setSaving(true); setSaved(false);
    try {
      const row = await saveInstructorNotes(courseId, lessonId, baseline.revision, draft);
      setBaseline(row); client.setQueryData(queryKey, row); setSaved(true);
    } catch (failure) { setError((failure as Error).message); }
    finally { setSaving(false); }
  }

  async function loadSaved() {
    const result = await query.refetch();
    if (result.data && !result.error) {
      setBaseline(result.data);
      setDraft(Object.fromEntries(FIELDS.map(({ key }) => [key, result.data[key]])) as unknown as InstructorNotesDraft);
      setError(null); setSaved(false);
    } else if (result.error) setError(result.error.message);
  }

  return (
    <section aria-label="Instructor teaching notes" className="space-y-5 text-left">
      <div className="space-y-2">
        <h3 className="text-xl font-semibold">Instructor notes</h3>
        <p className="text-sm text-muted-foreground max-w-prose">Private teaching content for this course’s assigned instructors and admins. These notes are separate from public lesson content and the learner’s “Your notes.” They are never included in learner downloads or lesson settings.</p>
      </div>
      {query.isPending && <p role="status">Checking instructor-notes access…</p>}
      {query.error && <div role="alert" className="space-y-3 text-sm"><p>{query.error.message}</p><Button variant="outline" onClick={() => void query.refetch()}>Retry access check</Button></div>}
      {draft && baseline && <>
        {FIELDS.map(({ key, label, help }) => <div key={key} className="space-y-2">
          <Label htmlFor={`staff-${lessonId}-${key}`}>{label}</Label>
          <Textarea id={`staff-${lessonId}-${key}`} aria-describedby={`staff-help-${lessonId}-${key}`} value={draft[key]} maxLength={20000} disabled={saving} className={key === 'teaching_notes' ? 'min-h-48' : 'min-h-28'} onChange={(event) => { setDraft({ ...draft, [key]: event.target.value }); setSaved(false); }} />
          <p id={`staff-help-${lessonId}-${key}`} className="text-xs text-muted-foreground">{help}</p>
        </div>)}
        {error && <div role="alert" className="text-sm space-y-2"><p>{error}</p><p>Loading the saved notes replaces the unsaved draft shown above.</p><Button variant="outline" disabled={saving || query.isFetching} onClick={() => void loadSaved()}>Load saved notes</Button></div>}
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => void save()} disabled={saving || !!error}>{saving ? 'Saving instructor notes…' : 'Save instructor notes'}</Button>
          <p role="status" className="text-sm text-muted-foreground">{saved ? 'Instructor notes saved' : `Saved revision ${baseline.revision}. Edits are not saved until you choose Save.`}</p>
        </div>
      </>}
    </section>
  );
}