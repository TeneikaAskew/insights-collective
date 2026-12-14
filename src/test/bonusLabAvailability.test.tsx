// ABOUTME: Checks permissions-aware HBCU availability and separate optional progress.
// ABOUTME: Uses isolated query results, including legacy pending metadata, not hosted publication changes.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { COURSE4_LESSONS, COURSE4_TEMPLATE } from '@/data/courseTemplates/googleAiEssentials';
const f = vi.hoisted(() => ({ published: true, missing: false, error: false, sections: true, items: true, calls: [] as any[] }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'viewer' } }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: (table: string) => {
  const filters: any = {};
  const result = () => ({ error: f.error ? { message: 'denied' } : null, data: table === 'courses' ? f.missing ? null : { id: 'lab', published: f.published } : table === 'modules' ? f.sections ? [{ id: 'section' }] : [] : f.items ? [{ id: 'stage' }] : [] });
  const q: any = { select: () => q, eq: (k: string, v: any) => { filters[k] = v; f.calls.push({ table, k, v }); return q; }, in: () => q, limit: () => q, maybeSingle: async () => result(), then: (resolve: any, reject: any) => Promise.resolve(result()).then(resolve, reject) };
  return q;
} } }));
import { BonusLabCard, readBonusAvailability } from '@/components/course/learn/guided/BonusLabCard';
const lab = { ...COURSE4_LESSONS[6].bonusLabs![1], status: 'pending-import' as const };
const mount = (allowDraft = false) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter><ul><BonusLabCard lab={lab} allowDraft={allowDraft} /></ul></MemoryRouter></QueryClientProvider>);
beforeEach(() => { f.published = true; f.missing = false; f.error = false; f.sections = true; f.items = true; f.calls = []; });
describe('HBCU bonus availability', () => {
  it('opens the existing published course even when stored metadata says pending import', async () => {
    mount();
    expect(await screen.findByRole('link', { name: `Open Bonus Lab: ${lab.title}` })).toHaveAttribute('href', `${lab.href}/learn`);
    expect(f.calls.filter(c => c.k === 'published')).toEqual([{ table: 'modules', k: 'published', v: true }, { table: 'content_items', k: 'published', v: true }]);
  });
  it('permits a readable draft only in authorized admin preview', async () => {
    f.published = false;
    expect(await readBonusAvailability('lab', false)).toBe(false);
    mount(true);
    expect(await screen.findByRole('link', { name: `Open Bonus Lab: ${lab.title}` })).toBeVisible();
  });
  it.each(['missing', 'sections', 'items', 'error'])('fails closed when %s blocks availability', async kind => {
    if (kind === 'missing') f.missing = true;
    if (kind === 'sections') f.sections = false;
    if (kind === 'items') f.items = false;
    if (kind === 'error') f.error = true;
    mount();
    await screen.findByText(kind === 'error' ? 'Could not verify bonus lab access. Refresh to try again.' : 'Bonus lab is not available in this view.');
    expect(screen.queryByRole('link')).toBeNull();
  });
  it('leaves Game Lab destination unchanged', async () => {
    render(<MemoryRouter><QueryClientProvider client={new QueryClient()}><ul><BonusLabCard lab={COURSE4_LESSONS[6].bonusLabs![0]} /></ul></QueryClientProvider></MemoryRouter>);
    expect(screen.getByRole('link')).toHaveAttribute('href', '/courses/a17e0000-0000-4000-8000-000000000045');
  });
  it('keeps both bonus labs out of the seven core completion item IDs', () => {
    expect(COURSE4_TEMPLATE.itemIds).toHaveLength(7);
    expect(COURSE4_LESSONS).toHaveLength(7);
    expect(COURSE4_LESSONS.filter(l => l.bonusLabs?.length)).toHaveLength(1);
    expect(COURSE4_LESSONS[6].bonusLabs).toHaveLength(2);
    expect(COURSE4_TEMPLATE.itemIds).not.toContain(lab.href.split('/').pop());
  });
});