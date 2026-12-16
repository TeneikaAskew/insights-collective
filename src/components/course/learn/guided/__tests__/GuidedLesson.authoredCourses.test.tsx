// ABOUTME: Renders an imported Course 1 lesson through the shared GuidedLesson to check image, prompt and checkpoint.
// ABOUTME: Confirms completion is saved only after the reflection and explicit checkpoint.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@/test/utils/test-utils';
import userEvent from '@testing-library/user-event';
import { AUTHORED_COURSE_TEMPLATES } from '@/data/courseTemplates/googleAiEssentialsCourses';
import { GuidedLesson } from '../GuidedLesson';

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

describe('Imported Course 1 lesson', () => {
  it('shows the slide image with alt text and completes only via the checkpoint', async () => {
    const config = AUTHORED_COURSE_TEMPLATES[1].lessons[0];
    const onMarkDone = vi.fn().mockResolvedValue(true);
    render(<GuidedLesson itemId="c1-0" config={config} isCompleted={false} userId="learner-1" onMarkDone={onMarkDone} />);
    expect(screen.getByRole('img', { name: /Original image embedded in slide \d+/ })).toBeInTheDocument();
    expect(screen.getByText('Stage 1 of 6')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Show full prompt' }));
    expect((screen.getByRole('textbox', { name: /prompt/i }) as HTMLTextAreaElement).value).toBe(config.stage.promptTemplate);
    expect(onMarkDone).not.toHaveBeenCalled();
    await userEvent.type(screen.getByLabelText(/distinguish an AI feature from a fixed rule/), 'A fixed rule always gives the same answer.');
    await userEvent.click(screen.getByLabelText(config.stage.checkpointLabel));
    await userEvent.click(screen.getByRole('button', { name: 'Confirm and save checkpoint' }));
    await waitFor(() => expect(onMarkDone).toHaveBeenCalledWith('c1-0', 'checkpoint'));
  });

  it('shows the words of text-only source slides as text cards, not an image slot', () => {
    const config = AUTHORED_COURSE_TEMPLATES[1].lessons[2];
    render(<GuidedLesson itemId="c1-2" config={config} isCompleted={false} userId="learner-1" onMarkDone={vi.fn()} />);
    expect(screen.getByRole('region', { name: 'Text of source slide 21' })).toHaveTextContent('What is AI?');
    expect(screen.getByRole('region', { name: 'Text of source slide 22' })).toHaveTextContent('Machines learning and adapting to make decisions mimicking humans');
    expect(screen.queryByText('No picture on the original slides')).toBeNull();
    expect(screen.queryByText(/source asset needed|screenshot slot/i)).toBeNull();
    expect(within(screen.getByTestId('guided-media')).queryByRole('img')).toBeNull();
    expect(screen.queryByText(/pending import/i)).toBeNull();
  });
});
