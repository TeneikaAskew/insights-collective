// ABOUTME: Component tests for context-field guided lessons (Course 4): personalization, expander, pending slots, bonus labs.
// ABOUTME: Confirms no game selector appears and only the confirmed checkpoint saves completion.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@/test/utils/test-utils';
import userEvent from '@testing-library/user-event';
import { COURSE4_LESSONS } from '@/data/courseTemplates/googleAiEssentials';
import { GuidedLesson } from '../GuidedLesson';

function renderLesson(index: number, onMarkDone = vi.fn().mockResolvedValue(true)) {
  render(<GuidedLesson itemId={`c4-${index}`} config={COURSE4_LESSONS[index]} isCompleted={false} userId="learner-1" onMarkDone={onMarkDone} />);
  return onMarkDone;
}

beforeEach(() => {
  const values = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: vi.fn((key: string) => values.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => { values.set(key, value); }),
    removeItem: vi.fn(),
    clear: vi.fn(),
  });
});
afterEach(() => vi.unstubAllGlobals());

describe('GuidedLesson with product context fields', () => {
  it('has no game selector and personalizes the expandable full prompt', async () => {
    renderLesson(0);
    expect(screen.queryByRole('radiogroup')).toBeNull();
    expect(screen.queryByRole('textbox', { name: 'Editable Gemini prompt' })).toBeNull();
    const toggle = screen.getByRole('button', { name: 'Show full prompt' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await userEvent.type(screen.getByLabelText('Product name'), 'Shift Swap');
    await userEvent.type(screen.getByLabelText('Who is it for?'), 'student workers');
    await userEvent.click(toggle);
    const prompt = screen.getByRole('textbox', { name: 'Editable Gemini prompt' }) as HTMLTextAreaElement;
    expect(prompt.value).toContain('My audience is student workers.');
    expect(prompt.value).toContain('[Describe the problem/experience]');
  });

  it('shows the authentic slide screenshot with source, enlarge control, and citation', () => {
    renderLesson(0);
    expect(screen.queryByText('Draft scaffold — authored content pending import')).toBeNull();
    expect(screen.getByRole('button', { name: 'Enlarge' })).toBeInTheDocument();
    expect(screen.getByText(/Source: Google AI Essentials v3 compressed\.pptx, slide068_picture01\.png/)).toBeInTheDocument();
    expect(screen.getByText(/slides 65–68/)).toBeInTheDocument();
  });

  it('shows optional bonus labs only on the final lesson without affecting completion', async () => {
    const onMarkDone = renderLesson(6);
    expect(screen.getByRole('heading', { name: 'Optional bonus labs' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open Bonus Lab: Build Your First AI Game' })).toHaveAttribute('href', '/courses/a17e0000-0000-4000-8000-000000000045');
    expect(await screen.findByText(/Bonus lab is not available|Could not verify bonus lab access/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Open Bonus Lab: Build Your First AI Game' }));
    expect(onMarkDone).not.toHaveBeenCalled();
  });

  it('does not list bonus labs on earlier lessons', () => {
    renderLesson(3);
    expect(screen.queryByRole('heading', { name: 'Optional bonus labs' })).toBeNull();
  });
});
