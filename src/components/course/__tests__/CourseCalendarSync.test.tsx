// ABOUTME: CourseCalendarSync must not call get_my_calendar_feed_token for a signed-out viewer: the RPC has EXECUTE
// ABOUTME: revoked from anon, so the call could only fail (owner live audit, T-41). With a session it is called once.
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@/test/utils/test-utils';
import { mockSupabaseClient, resetSupabaseMock } from '@/test/mocks/supabase';
import { CourseCalendarSync } from '../CourseCalendarSync';

vi.mock('@/hooks/useCourseCalendar', () => ({ useCourseCalendar: () => ({ events: [], isLoading: false }) }));

const COURSE_ID = '123e4567-e89b-12d3-a456-426614174000';
const getSession = mockSupabaseClient.auth.getSession as ReturnType<typeof vi.fn>;
const rpc = mockSupabaseClient.rpc as ReturnType<typeof vi.fn>;

describe('CourseCalendarSync feed token', () => {
  beforeEach(() => {
    resetSupabaseMock();
  });

  it('does not call the feed-token RPC when there is no session, and shows the enrolment hint', async () => {
    getSession.mockResolvedValue({ data: { session: null }, error: null });
    render(<CourseCalendarSync courseId={COURSE_ID} courseTitle="Stubbed Course" />);
    await waitFor(() => expect(getSession).toHaveBeenCalled());
    expect(await screen.findByText(/available once you are enrolled/i)).toBeInTheDocument();
    expect(rpc).not.toHaveBeenCalledWith('get_my_calendar_feed_token', expect.anything());
  });

  it('calls the feed-token RPC once for the course when a session exists', async () => {
    getSession.mockResolvedValue({ data: { session: { user: { id: 'user-1' } } }, error: null });
    rpc.mockResolvedValue({ data: '11111111-2222-4333-8444-555555555555', error: null });
    render(<CourseCalendarSync courseId={COURSE_ID} courseTitle="Stubbed Course" />);
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('get_my_calendar_feed_token', { p_course_id: COURSE_ID }));
    expect(rpc.mock.calls.filter((c) => c[0] === 'get_my_calendar_feed_token')).toHaveLength(1);
    expect(screen.queryByText(/available once you are enrolled/i)).not.toBeInTheDocument();
  });
});
