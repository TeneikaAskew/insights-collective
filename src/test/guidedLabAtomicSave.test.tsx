// ABOUTME: Verifies atomic guided settings writes and editor switching against a versioned isolated store.
// ABOUTME: Covers simultaneous writers, denied/no-op/error paths and double-edit readback, not hosted persistence.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AI_GAME_LAB_LESSONS } from '@/data/courseTemplates/aiGameLab';

const f = vi.hoisted(() => ({ rows: new Map<string, any>(), writes: [] as any[], denied: false, error: null as any, hold: null as Promise<void> | null, user: 'instructor' }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: f.user ? { id: f.user } : null }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: () => {
  let patch: any;
  const filters: Record<string, any> = {};
  const q: any = {
    select: () => q,
    eq: (key: string, value: any) => { filters[key] = value; return q; },
    is: (key: string, value: any) => { filters[key] = value; return q; },
    update: (value: any) => { patch = value; return q; },
    maybeSingle: async () => {
      if (patch && f.hold) await f.hold;
      if (f.error) return { data: null, error: f.error };
      const row = f.rows.get(filters.id);
      if (!patch) return { data: row ? structuredClone(row) : null, error: null };
      f.writes.push({ patch, filters: { ...filters } });
      // Predicates are evaluated at commit time, not in a preceding read.
      const match = row && row.updated_at === filters.updated_at && JSON.stringify(row.settings) === filters.settings;
      if (f.denied || !match) return { data: null, error: null };
      const saved = { ...row, settings: structuredClone(patch.settings), updated_at: `version-${f.writes.length}` };
      f.rows.set(saved.id, saved);
      return { data: structuredClone(saved), error: null };
    },
  };
  return q;
} } }));
import { saveGuidedSettings, GUIDED_SAVE_CONFLICT } from '@/services/guidedLabSave';
import { GuidedLabEditor } from '@/components/course/builder/guided/GuidedLabEditor';

function seed(id = 'a', index = 0, version: string | null = 'base') {
  const row = { id, updated_at: version, settings: { unrelated: { retained: true }, guidedLesson: structuredClone(AI_GAME_LAB_LESSONS[index]) } };
  f.rows.set(id, structuredClone(row));
  return row as any;
}
beforeEach(() => { f.rows.clear(); f.writes = []; f.denied = false; f.error = null; f.hold = null; f.user = 'instructor'; });

describe('Atomic guided settings write', () => {
  it('allows only one of two simultaneous editors of the same version to commit', async () => {
    const row = seed();
    let release!: () => void;
    f.hold = new Promise<void>(r => { release = r; });
    const one = saveGuidedSettings('a', row.settings, row.updated_at, { ...row.settings, winner: 'one' });
    const two = saveGuidedSettings('a', row.settings, row.updated_at, { ...row.settings, winner: 'two' });
    release();
    const results = await Promise.all([one, two]);
    expect(results.filter(r => r.ok)).toHaveLength(1);
    expect(results.filter(r => !r.ok)).toEqual([{ ok: false, error: GUIDED_SAVE_CONFLICT }]);
    expect(f.rows.get('a').settings.winner).toBe('one');
    expect(f.writes.every(w => w.filters.id === 'a' && w.filters.updated_at === 'base' && w.filters.settings === JSON.stringify(row.settings))).toBe(true);
  });
  it('matches a known null version, but never writes an unknown version', async () => {
    const row = seed('a', 0, null);
    expect((await saveGuidedSettings('a', row.settings, undefined, row.settings)).ok).toBe(false);
    expect(f.writes).toHaveLength(0);
    expect((await saveGuidedSettings('a', row.settings, null, { ...row.settings, extra: true })).ok).toBe(true);
    expect(f.writes[0].filters.updated_at).toBeNull();
  });
  it('fails on stale settings even if a timestamp is equal', async () => {
    const row = seed();
    f.rows.get('a').settings.extra = true;
    expect(await saveGuidedSettings('a', row.settings, 'base', row.settings)).toEqual({ ok: false, error: GUIDED_SAVE_CONFLICT });
    expect(f.rows.get('a').settings.extra).toBe(true);
  });
  it('denied zero-row saves are not success, and preserve all settings', async () => {
    const row = seed(); f.denied = true;
    const result = await saveGuidedSettings('a', row.settings, 'base', { changed: true });
    expect(result.ok).toBe(false);
    expect(result).toMatchObject({ error: expect.stringContaining('changed no rows') });
    expect(f.rows.get('a').settings).toEqual(row.settings);
  });
  it('missing/unauthorized reads and errors are distinct failed outcomes', async () => {
    expect((await saveGuidedSettings('missing', {}, 'base', {})).ok).toBe(false);
    f.error = { message: 'permission denied' };
    expect(await saveGuidedSettings('a', {}, 'base', {})).toEqual({ ok: false, error: 'Lab stage not saved: permission denied' });
  });
});

describe('Guided editor saves', () => {
  it('adopts a confirmed title/body timestamp change without losing the stage draft', async () => {
    const a = seed();
    const view = render(<GuidedLabEditor item={a} />);
    fireEvent.change(screen.getByLabelText('Stage title'), { target: { value: 'Unsaved stage draft' } });
    const normalSave = { ...a, title: 'Saved regular title', updated_at: 'normal-save' };
    f.rows.set('a', structuredClone(normalSave));
    view.rerender(<GuidedLabEditor item={normalSave} />);
    expect(screen.getByLabelText('Stage title')).toHaveValue('Unsaved stage draft');
    fireEvent.click(screen.getByRole('button', { name: 'Save lab stage' }));
    await screen.findByText('Lab stage saved.');
    expect(f.writes[0].filters.updated_at).toBe('normal-save');
    expect(f.rows.get('a').settings.guidedLesson.stage.title).toBe('Unsaved stage draft');
  });
  it('edit A, save, navigate, return, edit B, save and reload independently read back both', async () => {
    const a = seed(); const b = seed('b', 1);
    const view = render(<GuidedLabEditor item={a} />);
    fireEvent.change(screen.getByLabelText('Stage title'), { target: { value: 'Edit A' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save lab stage' }));
    await screen.findByText('Lab stage saved.');
    view.rerender(<GuidedLabEditor item={b} />);
    view.rerender(<GuidedLabEditor item={a} />);
    expect(screen.getByLabelText('Stage title')).toHaveValue('Edit A');
    fireEvent.change(screen.getByLabelText('Tool name'), { target: { value: 'Edit B' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save lab stage' }));
    await screen.findByText('Lab stage saved.');
    const stored = structuredClone(f.rows.get('a'));
    expect(stored.settings.guidedLesson.stage.title).toBe('Edit A');
    expect(stored.settings.guidedLesson.stage.tool).toBe('Edit B');
    expect(stored.settings.unrelated).toEqual({ retained: true });
    view.unmount();
    render(<GuidedLabEditor item={stored} />);
    expect(screen.getByLabelText('Stage title')).toHaveValue('Edit A');
    expect(screen.getByLabelText('Tool name')).toHaveValue('Edit B');
    expect(f.rows.get('b')).toEqual(b);
  });
  it('a delayed save after switching does not change the other editor or leave it saving', async () => {
    const a = seed(); const b = seed('b', 1);
    let release!: () => void; f.hold = new Promise<void>(r => { release = r; });
    const view = render(<GuidedLabEditor item={a} />);
    fireEvent.change(screen.getByLabelText('Stage title'), { target: { value: 'Delayed A' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save lab stage' }));
    view.rerender(<GuidedLabEditor item={b} />);
    release();
    await waitFor(() => expect(f.rows.get('a').settings.guidedLesson.stage.title).toBe('Delayed A'));
    expect(screen.getByLabelText('Stage title')).toHaveValue(b.settings.guidedLesson.stage.title);
    expect(screen.getByRole('button', { name: 'Save lab stage' })).toBeEnabled();
    expect(screen.queryByText('Lab stage saved.')).toBeNull();
    expect(f.rows.get('b')).toEqual(b);
  });
  it('an unauthorized editor gets failure and never success', async () => {
    const a = seed(); f.denied = true;
    render(<GuidedLabEditor item={a} />);
    fireEvent.click(screen.getByRole('button', { name: 'Save lab stage' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('changed no rows');
    expect(screen.queryByText('Lab stage saved.')).toBeNull();
    expect(f.rows.get('a')).toEqual(a);
  });
  it('a late save from an earlier A visit cannot reset a new A draft after A→B→A', async () => {
    const a = seed(); const b = seed('b', 1);
    let release!: () => void; f.hold = new Promise<void>(r => { release = r; });
    const view = render(<GuidedLabEditor item={a} />);
    fireEvent.change(screen.getByLabelText('Stage title'), { target: { value: 'Older A save' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save lab stage' }));
    view.rerender(<GuidedLabEditor item={b} />);
    view.rerender(<GuidedLabEditor item={a} />);
    fireEvent.change(screen.getByLabelText('Stage title'), { target: { value: 'Current A draft' } });
    release();
    await waitFor(() => expect(f.rows.get('a').settings.guidedLesson.stage.title).toBe('Older A save'));
    expect(screen.getByLabelText('Stage title')).toHaveValue('Current A draft');
    expect(screen.queryByText('Lab stage saved.')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Save lab stage' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('changed somewhere else');
    expect(f.rows.get('a').settings.guidedLesson.stage.title).toBe('Older A save');
  });
});