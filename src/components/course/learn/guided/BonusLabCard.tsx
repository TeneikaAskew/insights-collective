// ABOUTME: Resolves HBCU bonus availability from readable hosted courses and lessons.
// ABOUTME: Published learner access and authorized draft preview remain separate from optional progress.
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Clock } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { GuidedBonusLab } from './guidedLesson';
import { hasPublishedCurriculum } from '@/utils/coursePublish';

export async function readBonusAvailability(courseId: string, allowDraft: boolean): Promise<boolean> {
  const { data: course, error } = await supabase.from('courses').select('id, published').eq('id', courseId).maybeSingle();
  if (error) throw error;
  if (!course || (!allowDraft && course.published !== true)) return false;
  if (!allowDraft) return hasPublishedCurriculum(courseId);
  let sections = supabase.from('modules').select('id').eq('course_id', courseId);
  if (!allowDraft) sections = sections.eq('published', true);
  const { data: modules, error: moduleError } = await sections;
  if (moduleError) throw moduleError;
  if (!modules?.length) return false;
  let lessons = supabase.from('content_items').select('id').eq('course_id', courseId).in('module_id', modules.map(m => m.id));
  if (!allowDraft) lessons = lessons.eq('published', true);
  const { data: items, error: itemError } = await lessons.limit(1);
  if (itemError) throw itemError;
  return Boolean(items?.length);
}

export function BonusLabCard({ lab, allowDraft = false }: { lab: GuidedBonusLab; allowDraft?: boolean }) {
  const { user } = useAuth();
  const hosted = lab.id === 'hbcu-horizons';
  const courseId = lab.href.match(/^\/courses\/([\da-f-]{36})(?:\/learn)?$/i)?.[1];
  const query = useQuery({
    queryKey: ['bonus-lab-availability', courseId, user?.id ?? null, allowDraft],
    queryFn: () => readBonusAvailability(courseId!, allowDraft),
    enabled: hosted && Boolean(courseId),
    retry: false,
    staleTime: 0,
  });
  const available = hosted ? query.data === true && !query.isError && !query.isFetching : lab.status === 'available';
  return <li className="flex flex-col rounded-xl border border-border bg-card p-4">
    <div className="flex flex-wrap items-center gap-2">
      <Badge variant="outline">Optional</Badge>
      <Badge variant="secondary" className="gap-1"><Clock className="h-3 w-3" aria-hidden />{lab.durationMinutes} min</Badge>
    </div>
    <p className="mt-3 font-semibold">{lab.title}</p>
    <p className="mt-1 flex-1 text-xs leading-relaxed text-muted-foreground">{lab.description}</p>
    {available ? <Button asChild variant="outline" size="sm" className="mt-3 self-start">
      <Link to={hosted ? `/courses/${courseId}/learn` : lab.href} aria-label={`Open Bonus Lab: ${lab.title}`}>Open Bonus Lab</Link>
    </Button> : <p role="status" className="mt-3 text-xs font-medium text-muted-foreground">
      {hosted && query.isFetching ? 'Checking bonus lab availability…' : hosted && query.isError ? 'Could not verify bonus lab access. Refresh to try again.' : 'Bonus lab is not available in this view.'}
    </p>}
  </li>;
}