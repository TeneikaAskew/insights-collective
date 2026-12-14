// ABOUTME: Prevents obsolete lesson discussion reads from updating or reporting on the current lesson.
// ABOUTME: Tests genuine read errors and retry without hosting discussion writes.
import { render, screen, act, fireEvent } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
const f = vi.hoisted(() => ({ read: vi.fn(), toast: vi.fn() }));
vi.mock('@/services/contentDiscussionService', () => ({ default: { getDiscussions: f.read } }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: f.toast }) }));
import InlineDiscussionWidget from '@/components/course/discussions/InlineDiscussionWidget';
beforeEach(() => { f.read.mockReset(); f.toast.mockReset(); });
it('ignores a delayed rejected read after switching lessons', async () => {
  let reject!: (e: Error) => void;
  f.read.mockImplementationOnce(() => new Promise((_, r) => { reject = r; })).mockResolvedValue([]);
  const view = render(<InlineDiscussionWidget contentItemId="a" />);
  view.rerender(<InlineDiscussionWidget contentItemId="b" />);
  await screen.findByText('No discussions yet. Be the first to start a conversation!');
  await act(async () => reject(new Error('Failed to fetch')));
  expect(f.toast).not.toHaveBeenCalled();
  expect(screen.queryByRole('alert')).toBeNull();
});
it('shows a real failure rather than an empty list and retries', async () => {
  f.read.mockRejectedValueOnce(new Error('Failed to fetch')).mockResolvedValue([]);
  render(<InlineDiscussionWidget contentItemId="a" />);
  await screen.findByText('Discussions could not be loaded. Try again.');
  expect(screen.queryByText('No discussions yet. Be the first to start a conversation!')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Retry discussions' }));
  await screen.findByText('No discussions yet. Be the first to start a conversation!');
  expect(f.read).toHaveBeenCalledTimes(2);
});
it('does not report a document-navigation fetch cancellation', async () => {
  let reject!: (e: Error) => void;
  f.read.mockImplementation(() => new Promise((_, r) => { reject = r; }));
  render(<InlineDiscussionWidget contentItemId="a" />);
  fireEvent(window, new Event('pagehide'));
  await act(async () => reject(new Error('Failed to fetch')));
  expect(f.toast).not.toHaveBeenCalled();
  expect(screen.queryByRole('alert')).toBeNull();
});