// ABOUTME: Component regressions for game/custom selection, editable prompts, checkpoint saves, and reflection gating.
// ABOUTME: No navigation or scroll handler is used; only the explicit confirmed checkpoint may call onMarkDone.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@/test/utils/test-utils';
import userEvent from '@testing-library/user-event';
import { AI_GAME_LAB_LESSONS } from '@/data/courseTemplates/aiGameLab';
import { GuidedLesson } from '../GuidedLesson';

function renderLesson(overrides: Partial<Parameters<typeof GuidedLesson>[0]> = {}) {
  const onMarkDone = overrides.onMarkDone || vi.fn().mockResolvedValue(true);
  const view = render(
    <GuidedLesson
      itemId="item-imagine"
      config={AI_GAME_LAB_LESSONS[0]}
      isCompleted={false}
      userId="learner-1"
      onMarkDone={onMarkDone}
      {...overrides}
    />,
  );
  return { onMarkDone, ...view };
}

beforeEach(() => {
  const values = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: vi.fn((key: string) => values.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => { values.set(key, value); }),
    removeItem: vi.fn((key: string) => { values.delete(key); }),
    clear: vi.fn(() => { values.clear(); }),
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('GuidedLesson', () => {
  it('customizes the editable prompt for a selected preset game', async () => {
    renderLesson();
    await userEvent.click(screen.getByRole('radio', { name: /Reaction Rush/ }));
    const prompt = screen.getByRole('textbox', { name: 'Editable Gemini prompt' });
    expect((prompt as HTMLTextAreaElement).value).toContain('"Reaction Rush"');
    expect((prompt as HTMLTextAreaElement).value).toContain('reaction-time game');
  });

  it('uses custom name and description fields in the prompt and recovers them on remount', async () => {
    const first = renderLesson();
    await userEvent.click(screen.getByRole('radio', { name: /Custom Game/ }));
    await userEvent.type(screen.getByLabelText('Your game name'), 'Shape Sort Sprint');
    await userEvent.type(screen.getByLabelText('What does the player do?'), 'Sort shapes into matching bins.');
    expect((screen.getByRole('textbox', { name: 'Editable Gemini prompt' }) as HTMLTextAreaElement).value).toContain('Shape Sort Sprint');
    await waitFor(() => expect(window.localStorage.getItem('guided-lesson:learner-1:ai-game-lab-gemini-to-antigravity')).toContain('Shape Sort Sprint'));
    first.unmount();
    renderLesson();
    expect(screen.getByLabelText('Your game name')).toHaveValue('Shape Sort Sprint');
    expect(screen.getByLabelText('What does the player do?')).toHaveValue('Sort shapes into matching bins.');
    expect((screen.getByRole('textbox', { name: 'Editable Gemini prompt' }) as HTMLTextAreaElement).value).toContain('Sort shapes into matching bins.');
  });

  it('copies the edited prompt and reports success only after the clipboard resolves', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    renderLesson();
    const prompt = screen.getByRole('textbox', { name: 'Editable Gemini prompt' });
    await userEvent.clear(prompt);
    await userEvent.type(prompt, 'My edited prompt');
    await userEvent.click(screen.getByRole('button', { name: 'Copy prompt' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('My edited prompt'));
    expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument();
  });

  it('does not claim a copy when the clipboard fails', async () => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } });
    renderLesson();
    await userEvent.click(screen.getByRole('button', { name: 'Copy prompt' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('copy it manually');
    expect(screen.queryByRole('button', { name: 'Copied' })).not.toBeInTheDocument();
  });

  it('requires confirmation and emits only the checkpoint completion source', async () => {
    const { onMarkDone } = renderLesson();
    const save = screen.getByRole('button', { name: 'Confirm and save checkpoint' });
    expect(save).toBeDisabled();
    await userEvent.click(screen.getByLabelText(AI_GAME_LAB_LESSONS[0].stage.checkpointLabel));
    expect(save).toBeEnabled();
    await userEvent.click(save);
    await waitFor(() => expect(onMarkDone).toHaveBeenCalledWith('item-imagine', 'checkpoint'));
    expect(onMarkDone).toHaveBeenCalledTimes(1);
  });

  it('shows an honest error when the progress save fails', async () => {
    const onMarkDone = vi.fn().mockResolvedValue(false);
    renderLesson({ onMarkDone });
    await userEvent.click(screen.getByLabelText(AI_GAME_LAB_LESSONS[0].stage.checkpointLabel));
    await userEvent.click(screen.getByRole('button', { name: 'Confirm and save checkpoint' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Checkpoint not saved');
    expect(screen.queryByText('Checkpoint completed')).not.toBeInTheDocument();
  });

  it('keeps the final checkpoint locked until the required reflection is real', async () => {
    renderLesson({ itemId: 'item-showcase', config: AI_GAME_LAB_LESSONS[4] });
    await userEvent.click(screen.getByLabelText(AI_GAME_LAB_LESSONS[4].stage.checkpointLabel));
    expect(screen.getByRole('button', { name: 'Confirm and save checkpoint' })).toBeDisabled();
    await userEvent.type(screen.getByLabelText(/Your project reflection/), 'I built a local game and two browser checks still need work.');
    expect(screen.getByRole('button', { name: 'Confirm and save checkpoint' })).toBeEnabled();
  });

  it('offers a return-aware sign-in path instead of saving anonymous progress', () => {
    renderLesson({ userId: null });
    expect(screen.getByRole('button', { name: 'Confirm and save checkpoint' })).toBeDisabled();
    expect(screen.getByRole('link', { name: 'Sign in to save progress' })).toBeInTheDocument();
  });
});
