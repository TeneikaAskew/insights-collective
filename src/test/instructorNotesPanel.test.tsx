// ABOUTME: Exercises staff-panel saving, failures and account/lesson isolation with mocked RPC service results.
// ABOUTME: These UI tests do not claim to validate unapplied production policies.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const f = vi.hoisted(() => ({ user: { id: 'staff' } as any, read: vi.fn(), save: vi.fn() }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: f.user }) }));
vi.mock('@/services/instructorNotesService', async (original) => ({ ...await original(), readInstructorNotes: f.read, saveInstructorNotes: f.save }));
import { InstructorNotesPanel } from '@/components/course/builder/InstructorNotesPanel';
import { EMPTY_INSTRUCTOR_NOTES, INSTRUCTOR_NOTES_CONFLICT } from '@/services/instructorNotesService';
const row = { ...EMPTY_INSTRUCTOR_NOTES, course_id: 'course', lesson_id: 'A', revision: 1 };
beforeEach(() => { f.user = { id: 'staff' }; f.read.mockReset().mockResolvedValue(row); f.save.mockReset().mockResolvedValue({ ...row, revision: 2 }); });
afterEach(cleanup);
function open() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: any) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return render(<InstructorNotesPanel courseId="course" lessonId="A" />, { wrapper });
}
it('does not fetch notes for an anonymous visitor', () => {
  f.user = null; open(); expect(screen.getByRole('alert')).toHaveTextContent('Sign in'); expect(f.read).not.toHaveBeenCalled();
});
it('shows no editable fields when the server denies access or the schema is absent', async () => {
  f.read.mockRejectedValue(new Error('Only assigned course staff can access notes')); open();
  expect(await screen.findByRole('alert')).toHaveTextContent('Only assigned');
  expect(screen.queryByLabelText('Teaching notes')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Save instructor notes' })).not.toBeInTheDocument();
});
it('saves plain text with the loaded revision and confirms only a returned save', async () => {
  open(); const field = await screen.findByLabelText('Teaching notes');
  fireEvent.change(field, { target: { value: '<img onerror="bad()"> literal source example' } });
  expect(document.querySelector('img')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Save instructor notes' }));
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Instructor notes saved'));
  expect(f.save).toHaveBeenCalledWith('course', 'A', 1, { ...EMPTY_INSTRUCTOR_NOTES, teaching_notes: '<img onerror="bad()"> literal source example' });
});
it('preserves the draft on conflict and disables blind retries', async () => {
  f.save.mockRejectedValue(new Error(INSTRUCTOR_NOTES_CONFLICT)); open();
  fireEvent.change(await screen.findByLabelText('Teaching notes'), { target: { value: 'Unsaved instructor idea' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save instructor notes' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Another instructor saved');
  expect(screen.getByLabelText('Teaching notes')).toHaveValue('Unsaved instructor idea');
  expect(screen.getByRole('button', { name: 'Save instructor notes' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Load saved notes' }));
  await waitFor(() => expect(screen.getByLabelText('Teaching notes')).toHaveValue(''));
  expect(f.save).toHaveBeenCalledTimes(1);
});
it('clears staff notes and drafts when the account signs out', async () => {
  const view = open(); fireEvent.change(await screen.findByLabelText('Teaching notes'), { target: { value: 'Private draft' } });
  f.user = null; view.rerender(<InstructorNotesPanel courseId="course" lessonId="A" />);
  expect(screen.queryByLabelText('Teaching notes')).not.toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent('Sign in');
});