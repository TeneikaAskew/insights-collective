// ABOUTME: Proves the game lab and the HBCU Horizons lab render through the same GuidedLesson component and parts.
// ABOUTME: Differences between the two must come only from lesson data (stage count, activity vs context fields).

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@/test/utils/test-utils';
import { AI_GAME_LAB_LESSONS } from '@/data/courseTemplates/aiGameLab';
import { HBCU_LAB_TEMPLATE } from '@/data/courseTemplates/googleAiEssentials';
import type { GuidedLessonConfig } from '../guidedLesson';
import { GuidedLesson } from '../GuidedLesson';

const SHARED_PARTS = ['guided-stage-card', 'guided-stage-progress', 'guided-media', 'guided-prompt-card', 'guided-checkpoint'];

function renderLab(config: GuidedLessonConfig) {
  return render(<GuidedLesson itemId="x" config={config} isCompleted={false} userId="u" onMarkDone={vi.fn()} />);
}

beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: vi.fn(), removeItem: vi.fn(), clear: vi.fn() });
});
afterEach(() => vi.unstubAllGlobals());

describe('Guided Lab parity', () => {
  const labs: [string, GuidedLessonConfig[], number][] = [
    ['AI Game Lab', AI_GAME_LAB_LESSONS, 5],
    ['HBCU Horizons', HBCU_LAB_TEMPLATE.lessons, 6],
  ];

  it.each(labs)('%s renders every shared part, the Optional badge, and its stage count', (_name, lessons, count) => {
    const view = renderLab(lessons[1]);
    SHARED_PARTS.forEach((id) => expect(screen.getByTestId(id)).toBeInTheDocument());
    expect(screen.getByText(`Stage 2 of ${count}`)).toBeInTheDocument();
    expect(within(screen.getByTestId('guided-stage-progress')).getAllByRole('listitem')).toHaveLength(count);
    expect(screen.getByText('Optional lab')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy prompt' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirm and save checkpoint' })).toBeDisabled();
    view.unmount();
  });

  it('produces the same section skeleton for both labs; only the input block differs', () => {
    const skeleton = (config: GuidedLessonConfig) => {
      const view = renderLab(config);
      const root = screen.getByTestId(`guided-lesson-${config.stage.id}`);
      const ids = Array.from(root.children).map((el) => el.getAttribute('data-testid') || el.tagName.toLowerCase());
      view.unmount();
      return ids;
    };
    const game = skeleton(AI_GAME_LAB_LESSONS[0]);
    const hbcu = skeleton(HBCU_LAB_TEMPLATE.lessons[0]);
    const withoutInputs = (ids: string[]) => ids.filter((id) => id !== 'section');
    expect(withoutInputs(hbcu).filter((id) => id !== 'guided-pending')).toEqual(withoutInputs(game));
  });

  it('uses the activity picker for the game lab and context fields for HBCU, from data alone', () => {
    const a = renderLab(AI_GAME_LAB_LESSONS[0]);
    expect(screen.getByRole('radiogroup')).toBeInTheDocument();
    a.unmount();
    renderLab(HBCU_LAB_TEMPLATE.lessons[0]);
    expect(screen.queryByRole('radiogroup')).toBeNull();
    expect(screen.getByLabelText('App name')).toBeInTheDocument();
  });
});
