// ABOUTME: Keeps late course-role checks from authorizing the wrong lesson editor.
// ABOUTME: Covers course switching and sign-out without changing server permissions.
import { renderHook, waitFor, act } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
const f = vi.hoisted(() => ({ user: { id: 'qa' } as any, rpc: vi.fn(), roster: null as any }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: f.user }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  from: () => { const q: any = { select: () => q, eq: () => q, limit: () => q, maybeSingle: async () => ({ data: f.roster, error: null }), single: async () => ({ data: { roles: [] }, error: null }) }; return q; },
  rpc: f.rpc,
} }));
import { useCoursePermissions } from '@/hooks/useCoursePermissions';
const a = '11111111-1111-4111-8111-111111111111';
const b = '22222222-2222-4222-8222-222222222222';
beforeEach(() => { f.user = { id: 'qa' }; f.roster = null; f.rpc.mockReset(); });
it('ignores an obsolete instructor success after switching courses', async () => {
  let release!: (value: any) => void;
  f.rpc.mockImplementation((name: string, args: any) => name === 'is_course_instructor' && args.course_id_param === a
    ? new Promise(r => { release = r; }) : Promise.resolve({ data: false, error: null }));
  const view = renderHook(({ id }) => useCoursePermissions(id), { initialProps: { id: a } });
  await waitFor(() => expect(release).toBeTypeOf('function'));
  view.rerender({ id: b });
  await waitFor(() => expect(view.result.current.loading).toBe(false));
  await act(async () => release({ data: true, error: null }));
  expect(view.result.current.canEdit).toBe(false);
  expect(view.result.current.isInstructor).toBe(false);
});
it('clears staff flags when the account signs out', async () => {
  f.rpc.mockResolvedValue({ data: true, error: null });
  const view = renderHook(() => useCoursePermissions(a));
  await waitFor(() => expect(view.result.current.canEdit).toBe(true));
  f.user = null;
  view.rerender();
  expect(view.result.current.canEdit).toBe(false);
  expect(view.result.current.isAdmin).toBe(false);
  expect(view.result.current.isInstructor).toBe(false);
});
it('recognizes the exact assigned instructor roster when the legacy helper returns false', async () => {
  f.roster = { id: 'assignment' };
  f.rpc.mockResolvedValue({ data: false, error: null });
  const view = renderHook(() => useCoursePermissions(a));
  await waitFor(() => expect(view.result.current.loading).toBe(false));
  expect(view.result.current.canEdit).toBe(true);
  expect(view.result.current.isInstructor).toBe(true);
  expect(view.result.current.isAdmin).toBe(false);
});