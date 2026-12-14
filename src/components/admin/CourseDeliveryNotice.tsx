// ABOUTME: Shows lesson delivery availability separately from the stored publication flag.
// ABOUTME: Uses current readable published sections and lessons without changing visibility.
import { useQuery } from '@tanstack/react-query';
import { hasPublishedCurriculum } from '@/utils/coursePublish';

export function CourseDeliveryNotice({ courseId }: { courseId: string }) {
  const query = useQuery({ queryKey: ['course-delivery', courseId], queryFn: () => hasPublishedCurriculum(courseId), staleTime: 0, retry: false });
  return <p role="status" className="mt-1 text-xs text-muted-foreground">
    {query.isFetching ? 'Checking lesson availability…' : query.isError ? 'Lesson availability could not be verified.' : query.data ? 'Published lessons available' : 'Not ready: no published lessons'}
  </p>;
}