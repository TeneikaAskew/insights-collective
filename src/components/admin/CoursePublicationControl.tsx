// ABOUTME: Explicit course publication action with title-specific confirmation and cancel.
// ABOUTME: Keeps preview separate and refuses a confirmation if the displayed state changed.
import { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Hint } from '@/components/ui/hint';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from '@/components/ui/alert-dialog';

export function CoursePublicationControl({ course, onConfirm }: {
  course: { id: string; title: string; published: boolean };
  onConfirm: () => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const action = course.published ? 'Unpublish' : 'Publish';
  useEffect(() => { setOpen(false); setFailed(false); }, [course.id, course.published]);
  const confirm = async () => {
    setPending(true);
    setFailed(false);
    try {
      if (await onConfirm()) setOpen(false);
      else setFailed(true);
    } catch { setFailed(true); }
    finally { setPending(false); }
  };
  return <>
    <Hint label={course.published ? 'Remove this course from the public catalog' : 'Add this course to the public catalog; an assigned instructor is required'}>
      <Button variant="outline" size="sm" aria-label={`${action} ${course.title}`} onClick={() => setOpen(true)}>
        {course.published ? <EyeOff className="mr-2 h-4 w-4" aria-hidden /> : <Eye className="mr-2 h-4 w-4" aria-hidden />}{action}
      </Button>
    </Hint>
    <AlertDialog open={open} onOpenChange={(value) => { if (!pending) { setOpen(value); setFailed(false); } }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{action} “{course.title}”?</AlertDialogTitle>
          <AlertDialogDescription>
            {course.published
              ? 'This removes the course from the public catalog. Existing lesson and learner records are not deleted.'
              : 'This makes the course visible in the public catalog. An instructor must be assigned first. Confirm that its content and privacy review are complete.'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {failed && <p role="alert" className="text-sm text-destructive">The course status was not changed. Review the error message and try again.</p>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <Button onClick={confirm} disabled={pending} aria-label={`Confirm ${action.toLowerCase()} ${course.title}`}>
            {pending ? 'Saving…' : `Confirm ${action.toLowerCase()}`}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>;
}