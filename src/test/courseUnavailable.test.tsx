// ABOUTME: Distinguishes unavailable curriculum from playback and completion.
// ABOUTME: Exercises learner overview and direct completion links without publication writes.
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
const toast = vi.hoisted(() => vi.fn());
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'qa-learner' } }) }));
vi.mock('@/hooks/useCoursePermissions', () => ({ useCoursePermissions: () => ({ canEdit: false }) }));
vi.mock('@/hooks/useCourseProgress', () => ({ useCourseProgress: () => ({ data: { percent: 0, doneItemIds: [], modules: [], totalItems: 0, completedItems: 0, isComplete: false }, isLoading: false, markItemComplete: vi.fn(), refetch: vi.fn() }) }));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast }) }));
vi.mock('@/services/canvasContentService', () => ({ default: { getModules: async () => [] } }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: () => { const q: any = { select: () => q, eq: () => q, limit: async () => ({ data: [] }), single: async () => ({ data: { id: 'course', title: 'Unavailable course' }, error: null }) }; return q; } } }));
import CourseLearn from '@/pages/CourseLearn';
it.each(['/courses/course/learn', '/courses/course/learn/complete/summary'])('fails closed on %s when there is no published curriculum', async path => {
  render(<MemoryRouter initialEntries={[path]}><Routes><Route path="/courses/:courseId/learn/:moduleId?/:itemId?" element={<CourseLearn />} /></Routes></MemoryRouter>);
  await screen.findByText('No published lessons are available in this course yet. Learning and completion are not available.');
  expect(screen.queryByText('Course complete')).toBeNull();
  expect(screen.queryByRole('button', { name: /Start course|Open course/ })).toBeNull();
  expect(screen.getByRole('link', { name: 'Back to courses' })).toHaveAttribute('href', '/courses');
});