// ABOUTME: Regression: Guided Lab stage edits survive lesson switches, build on each other and never overwrite newer work.
// ABOUTME: Uses an in-memory stand-in for content_items; it shows the editor's logic, not real database persistence.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AI_GAME_LAB_LESSONS } from '@/data/courseTemplates/aiGameLab';

const db = new Map<string, any>();
let denyUpdates = false;
const versions = new Map<string, string>();
const table = () => {
  let patch: any;
  const filters: Record<string, any> = {};
  const q: any = {
    select: () => q,
    eq: (column: string, value: any) => { filters[column] = value; return q; },
    is: (column: string, value: any) => { filters[column] = value; return q; },
    update: (value: any) => { patch = value; return q; },
    maybeSingle: async () => {
      const id = filters.id;
      if (!patch) return { data: db.has(id) ? { id, settings: structuredClone(db.get(id)), updated_at: versions.get(id) } : null, error: null };
      if (denyUpdates || !db.has(id) || versions.get(id) !== filters.updated_at || JSON.stringify(db.get(id)) !== filters.settings) return { data: null, error: null };
      db.set(id, structuredClone(patch.settings));
      versions.set(id, versions.get(id) + '-saved');
      return { data: { id, settings: structuredClone(db.get(id)), updated_at: versions.get(id) }, error: null };
    },
  };
  return q;
};
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'instructor' } }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: vi.fn(() => table()) } }));

import { GuidedLabEditor } from '../GuidedLabEditor';

let n = 0;
const ids = () => { n += 1; return [`a-${n}`, `b-${n}`]; };
const seed = (id: string, i: number) => { versions.set(id, 'base'); db.set(id, { guidedLesson: structuredClone(AI_GAME_LAB_LESSONS[i]) }); return { id, updated_at: versions.get(id), title: 't', type: 'page', settings: structuredClone(db.get(id)) } as any; };
const edit = async (label: string, value: string) => { const f = screen.getByLabelText(label); await userEvent.clear(f); await userEvent.type(f, value); };
const save = () => userEvent.click(screen.getByRole('button', { name: 'Save lab stage' }));

beforeEach(() => { denyUpdates = false; });

describe('GuidedLabEditor saving', () => {
  it('edit A, switch lessons, return, edit B: both edits are stored and read back', async () => {
    const [ia, ib] = ids();
    const a = seed(ia, 0); const b = seed(ib, 1);
    const { rerender, unmount } = render(<GuidedLabEditor item={a} />);
    await edit('Stage title', 'Edit A');
    await save();
    await screen.findByText('Lab stage saved.');
    rerender(<GuidedLabEditor item={b} />);
    rerender(<GuidedLabEditor item={a} />);
    expect(screen.getByLabelText('Stage title')).toHaveValue('Edit A');
    await edit('Tool name', 'Edit B');
    await save();
    await screen.findByText('Lab stage saved.');
    unmount();
    expect(db.get(ia).guidedLesson.stage.title).toBe('Edit A');
    expect(db.get(ia).guidedLesson.stage.tool).toBe('Edit B');
    render(<GuidedLabEditor item={{ ...a, settings: structuredClone(db.get(ia)) }} />);
    expect(screen.getByLabelText('Stage title')).toHaveValue('Edit A');
    expect(screen.getByLabelText('Tool name')).toHaveValue('Edit B');
  });

  it('refuses to save over a change made in another tab', async () => {
    const [ia] = ids();
    const a = seed(ia, 0);
    render(<GuidedLabEditor item={a} />);
    db.get(ia).guidedLesson.stage.title = 'Saved in another tab';
    await edit('Stage title', 'Stale tab edit');
    await save();
    expect(await screen.findByRole('alert')).toHaveTextContent('changed somewhere else');
    expect(db.get(ia).guidedLesson.stage.title).toBe('Saved in another tab');
  });

  it('reports a save that changed no rows (no edit permission) as a failure', async () => {
    const [ia] = ids();
    const a = seed(ia, 0);
    render(<GuidedLabEditor item={a} />);
    denyUpdates = true;
    await edit('Stage title', 'Not allowed');
    await save();
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save the lab stage');
    await waitFor(() => expect(db.get(ia).guidedLesson.stage.title).toBe(AI_GAME_LAB_LESSONS[0].stage.title));
  });
});
