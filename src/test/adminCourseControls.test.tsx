// ABOUTME: Regression coverage for course drawer state and admin navigation controls.
// ABOUTME: Exercises refreshed publication actions without changing hosted records.
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AdminCourses from '@/pages/AdminCourses';
import AdminLayout from '@/pages/admin/AdminLayout';
import { TooltipProvider } from '@/components/ui/tooltip';

const fixture = vi.hoisted(() => ({ courses: [] as any[] }));

// lucide's closed eye (EyeOff) is the only eye icon carrying the diagonal slash path.
const hasClosedEye = (button: HTMLElement) =>
  Array.from(button.querySelectorAll('svg path')).some(path => path.getAttribute('d') === 'm2 2 20 20');

vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ isAdmin: true }) }));
vi.mock('@/components/layout/AppLayout', () => ({ default: ({ children }: any) => <div>{children}</div> }));
vi.mock('@/hooks/useCoursesManagement', () => ({ useCoursesManagement: () => ({ courses: fixture.courses, loading: false }) }));
vi.mock('@/hooks/useCourseRosterStats', () => ({ useCourseRosterStats: () => ({ statsByCourse: {} }) }));
vi.mock('@/hooks/useCourseEnrollments', () => ({ useCourseEnrollments: () => ({ enrollments: [], loading: false }) }));
vi.mock('@/hooks/useCourseCertificates', () => ({ useCourseCertificates: () => ({ certs: [], loading: false }) }));
vi.mock('@/components/admin/CourseProgressDashboard', () => ({ CourseProgressDashboard: () => null }));
vi.mock('@/components/admin/UnifiedExportReport', () => ({ UnifiedExportReport: () => null }));
vi.mock('@/components/admin/CourseDeliveryNotice', () => ({ CourseDeliveryNotice: () => null }));

describe('Admin course controls', () => {
  beforeEach(() => {
    fixture.courses = [{ id: 'course-1', title: 'Review course', description: '', published: false }];
  });

  it('reflects refreshed publication state in an open drawer in both directions', () => {
    const coursePage = () => <MemoryRouter><TooltipProvider><AdminCourses /></TooltipProvider></MemoryRouter>;
    const view = render(coursePage());
    fireEvent.click(screen.getByText('Review course'));
    expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'Publish Review course' })).toBeVisible();
    fixture.courses = [{ ...fixture.courses[0], published: true }];
    view.rerender(coursePage());
    expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'Unpublish Review course' })).toBeVisible();
    fixture.courses = [{ ...fixture.courses[0], published: false }];
    view.rerender(coursePage());
    expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'Publish Review course' })).toBeVisible();
  });

  it('minimizes and restores the sidebar while retaining named navigation links', () => {
    render(<MemoryRouter><AdminLayout /></MemoryRouter>);
    const sidebar = screen.getByRole('complementary', { name: 'Admin sidebar' });
    fireEvent.click(within(sidebar).getByRole('button', { name: 'Minimize admin sidebar' }));
    expect(sidebar).toHaveClass('w-16');
    expect(within(sidebar).getByRole('link', { name: 'Courses' })).toHaveAttribute('href', '/admin/courses');
    fireEvent.click(within(sidebar).getByRole('button', { name: 'Expand admin sidebar' }));
    expect(sidebar).toHaveClass('w-56');
  });

  it.each(['Courses', 'Users', 'Page visibility', 'Email log'])('automatically minimizes when selecting %s', (name) => {
    render(<MemoryRouter><AdminLayout /></MemoryRouter>);
    const sidebar = screen.getByRole('complementary', { name: 'Admin sidebar' });
    fireEvent.click(within(sidebar).getByRole('link', { name }));
    expect(sidebar).toHaveClass('w-16');
    fireEvent.click(within(sidebar).getByRole('button', { name: 'Expand admin sidebar' }));
    expect(sidebar).toHaveClass('w-56');
  });

  it('shows a closed eye in the course row when the course is published and an open eye when it is a draft', () => {
    fixture.courses = [{ id: 'course-1', title: 'Review course', description: '', published: true }];
    const publishedView = render(<MemoryRouter><TooltipProvider><AdminCourses /></TooltipProvider></MemoryRouter>);
    expect(hasClosedEye(screen.getByRole('button', { name: 'Unpublish Review course' }))).toBe(true);
    publishedView.unmount();

    fixture.courses = [{ id: 'course-1', title: 'Review course', description: '', published: false }];
    render(<MemoryRouter><TooltipProvider><AdminCourses /></TooltipProvider></MemoryRouter>);
    expect(hasClosedEye(screen.getByRole('button', { name: 'Publish Review course' }))).toBe(false);
  });

  it('shows a closed eye on the drawer action for a published course and an open eye after it is unpublished', () => {
    const coursePage = () => <MemoryRouter><TooltipProvider><AdminCourses /></TooltipProvider></MemoryRouter>;
    fixture.courses = [{ id: 'course-1', title: 'Review course', description: '', published: true }];
    const view = render(coursePage());
    fireEvent.click(screen.getByText('Review course'));
    expect(hasClosedEye(within(screen.getByRole('dialog')).getByRole('button', { name: 'Unpublish Review course' }))).toBe(true);

    fixture.courses = [{ ...fixture.courses[0], published: false }];
    view.rerender(coursePage());
    expect(hasClosedEye(within(screen.getByRole('dialog')).getByRole('button', { name: 'Publish Review course' }))).toBe(false);
  });
});