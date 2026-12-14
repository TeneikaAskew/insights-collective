// ABOUTME: Proves explicit labeled publication actions require confirmation and cancel never writes.
// ABOUTME: Uses isolated callbacks so no hosted course flags change during verification.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TooltipProvider } from '@/components/ui/tooltip';
import { CoursePublicationControl } from '@/components/admin/CoursePublicationControl';
describe('Course publication confirmation', () => {
  it.each([false, true])('requires confirmation for published=%s and cancel does nothing', async published => {
    const onConfirm = vi.fn().mockResolvedValue(true);
    const action = published ? 'Unpublish' : 'Publish';
    render(<TooltipProvider><CoursePublicationControl course={{ id: 'a', title: 'Course A', published }} onConfirm={onConfirm} /></TooltipProvider>);
    fireEvent.click(screen.getByRole('button', { name: `${action} Course A` }));
    expect(screen.getByRole('alertdialog')).toHaveTextContent(`${action} “Course A”?`);
    expect(screen.getByRole('alertdialog')).toHaveTextContent(published ? 'removes the course from the public catalog' : 'makes the course visible in the public catalog');
    expect(onConfirm).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onConfirm).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: `${action} Course A` }));
    fireEvent.click(screen.getByRole('button', { name: `Confirm ${action.toLowerCase()} Course A` }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
  it('failed saves never imply a changed status', async () => {
    render(<TooltipProvider><CoursePublicationControl course={{ id: 'a', title: 'Course A', published: false }} onConfirm={vi.fn().mockResolvedValue(false)} /></TooltipProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Publish Course A' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm publish Course A' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('status was not changed');
  });
  it('closes an obsolete confirmation when refreshed publication state changes', () => {
    const onConfirm = vi.fn();
    const view = render(<TooltipProvider><CoursePublicationControl course={{ id: 'a', title: 'Course A', published: false }} onConfirm={onConfirm} /></TooltipProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Publish Course A' }));
    view.rerender(<TooltipProvider><CoursePublicationControl course={{ id: 'a', title: 'Course A', published: true }} onConfirm={onConfirm} /></TooltipProvider>);
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(screen.getByRole('button', { name: 'Unpublish Course A' })).toBeVisible();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});