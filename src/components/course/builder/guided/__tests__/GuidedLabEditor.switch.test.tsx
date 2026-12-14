// ABOUTME: Regression: a saved Guided Lab edit survives switching to another lesson and back in the builder.
// ABOUTME: The builder passes its stale lesson copy back in; the editor must show and build on the saved version.

import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@/test/utils/test-utils';
import userEvent from '@testing-library/user-event';
import { AI_GAME_LAB_LESSONS } from '@/data/courseTemplates/aiGameLab';

const update = vi.fn(() => ({ eq: vi.fn().mockResolvedValue({ error: null }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: vi.fn(() => ({ update })) } }));

import { GuidedLabEditor } from '../GuidedLabEditor';

const lesson = (id: string, i: number) => ({ id, title: 't', type: 'page', settings: { guidedLesson: AI_GAME_LAB_LESSONS[i] } }) as any;

describe('GuidedLabEditor across lesson switches', () => {
  it('keeps the saved stage title after leaving and returning, and saves on top of it', async () => {
    const a = lesson('item-a', 0);
    const b = lesson('item-b', 1);
    const { rerender } = render(<GuidedLabEditor item={a} />);
    const title = screen.getByLabelText('Stage title');
    await userEvent.clear(title);
    await userEvent.type(title, 'Edited title');
    await userEvent.click(screen.getByRole('button', { name: 'Save lab stage' }));
    await waitFor(() => expect(screen.getByText('Lab stage saved.')).toBeInTheDocument());

    rerender(<GuidedLabEditor item={b} />);
    rerender(<GuidedLabEditor item={a} />);
    expect(screen.getByLabelText('Stage title')).toHaveValue('Edited title');

    await userEvent.click(screen.getByRole('button', { name: 'Save lab stage' }));
    await waitFor(() => expect(update).toHaveBeenCalledTimes(2));
    expect((update.mock.calls[1] as any)[0].settings.guidedLesson.stage.title).toBe('Edited title');
  });
});
