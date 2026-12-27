// ABOUTME: The Game Plan reader: overview, section by section navigation, deep links, progress and the PDF download.
// ABOUTME: Renders the page under a real router so URLs, redirects and back/next links are exercised end to end.

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import GamePlan from '@/pages/GamePlan';
import { GAME_PLAN_PDF, gamePlanSections } from '@/data/gamePlan';
import { GAME_PLAN_PROGRESS_KEY } from '@/hooks/useGamePlanProgress';

vi.mock('@/components/layout/AppLayout', () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

const LocationProbe = () => <div data-testid="location">{useLocation().pathname}</div>;

const renderAt = (url: string) =>
  render(
    <HelmetProvider context={{}}>
      <MemoryRouter initialEntries={[url]}>
        <Routes>
          <Route path="/resources/game-plan/:sectionId?" element={<GamePlan />} />
        </Routes>
        <LocationProbe />
      </MemoryRouter>
    </HelmetProvider>,
  );

const location = () => screen.getByTestId('location').textContent;
const first = gamePlanSections[0];
const second = gamePlanSections[1];
const last = gamePlanSections[gamePlanSections.length - 1];

/**
 * src/test/setup.ts swaps localStorage for bare vi.fn() stubs that store
 * nothing, so a persistence test against it can never see its own write.
 * Install a working in-memory Storage for this file.
 */
const installMemoryStorage = () => {
  const store = new Map<string, string>();
  const storage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, String(value)),
    removeItem: (key: string) => void store.delete(key),
    clear: () => store.clear(),
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    get length() {
      return store.size;
    },
  };
  Object.defineProperty(window, 'localStorage', { value: storage, configurable: true, writable: true });
};

describe('GamePlan page', () => {
  beforeEach(() => {
    installMemoryStorage();
  });

  it('shows the overview with every chapter, a start button and the PDF download', () => {
    renderAt('/resources/game-plan');

    expect(screen.getByRole('heading', { level: 1, name: 'The Game Plan' })).toBeInTheDocument();
    for (const chapter of ['The Arena', 'Your Strategy', 'The Teams', 'Game Time!']) {
      expect(screen.getByRole('heading', { level: 2, name: new RegExp(chapter) })).toBeInTheDocument();
    }
    expect(screen.getByRole('link', { name: /start the plan/i })).toHaveAttribute(
      'href',
      `/resources/game-plan/${first.id}`,
    );
    const download = screen.getByTestId('game-plan-download');
    expect(download).toHaveAttribute('href', GAME_PLAN_PDF);
    expect(download).toHaveAttribute('download');
  });

  it('moves section by section with Next and Previous', async () => {
    const user = userEvent.setup();
    renderAt('/resources/game-plan');

    await user.click(screen.getByRole('link', { name: /start the plan/i }));
    expect(location()).toBe(`/resources/game-plan/${first.id}`);
    expect(screen.getByRole('heading', { level: 1, name: first.title })).toBeInTheDocument();
    expect(screen.getByTestId('game-plan-position')).toHaveTextContent(`Section 1 of ${gamePlanSections.length}`);

    const pager = screen.getByRole('navigation', { name: /previous and next/i });
    await user.click(within(pager).getByRole('link', { name: new RegExp(`Next\\s*${second.title}`) }));
    expect(location()).toBe(`/resources/game-plan/${second.id}`);
    expect(screen.getByRole('heading', { level: 1, name: second.title })).toBeInTheDocument();

    const pager2 = screen.getByRole('navigation', { name: /previous and next/i });
    await user.click(within(pager2).getByRole('link', { name: new RegExp(`Previous\\s*${first.title}`) }));
    expect(location()).toBe(`/resources/game-plan/${first.id}`);
  });

  it('pages with the arrow keys', async () => {
    const user = userEvent.setup();
    renderAt(`/resources/game-plan/${second.id}`);

    await user.keyboard('{ArrowRight}');
    expect(location()).toBe(`/resources/game-plan/${gamePlanSections[2].id}`);
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(location()).toBe(`/resources/game-plan/${first.id}`);
  });

  it('leaves the arrow keys to a focused table so its hidden columns can be scrolled', async () => {
    const user = userEvent.setup();
    renderAt('/resources/game-plan/company-research-template');

    const region = screen.getByRole('region', { name: 'Scrollable table' });
    region.focus();
    expect(region).toHaveFocus();
    // One key at a time: Right then Left would leave and come straight back.
    await user.keyboard('{ArrowRight}');
    expect(location()).toBe('/resources/game-plan/company-research-template');
    await user.keyboard('{ArrowLeft}');
    expect(location()).toBe('/resources/game-plan/company-research-template');

    // Away from the table the shortcut works again.
    region.blur();
    await user.keyboard('{ArrowRight}');
    expect(location()).toBe('/resources/game-plan/how-to-research');
  });

  it('jumps straight to a section from the contents', async () => {
    const user = userEvent.setup();
    renderAt('/resources/game-plan');

    const contents = screen.getAllByRole('navigation', { name: 'Game Plan sections' })[0];
    await user.click(within(contents).getByRole('link', { name: /Elevator Spiel/ }));
    expect(location()).toBe('/resources/game-plan/elevator-spiel');
    expect(screen.getByRole('heading', { level: 1, name: 'Elevator Spiel' })).toBeInTheDocument();
  });

  it('opens a deep link directly and sends an unknown section back to the overview', () => {
    const { unmount } = renderAt('/resources/game-plan/target-companies');
    expect(screen.getByRole('heading', { level: 1, name: 'Target Companies' })).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();
    unmount();

    renderAt('/resources/game-plan/not-a-section');
    expect(location()).toBe('/resources/game-plan');
    expect(screen.getByRole('heading', { level: 1, name: 'The Game Plan' })).toBeInTheDocument();
  });

  it('records progress when a section is checked off and remembers it', async () => {
    const user = userEvent.setup();
    const { unmount } = renderAt(`/resources/game-plan/${first.id}`);

    expect(screen.getByTestId('game-plan-progress')).toHaveTextContent(`0 of ${gamePlanSections.length}`);
    await user.click(screen.getByRole('checkbox', { name: /mark this section as done/i }));
    expect(screen.getByTestId('game-plan-progress')).toHaveTextContent(`1 of ${gamePlanSections.length}`);
    expect(JSON.parse(window.localStorage.getItem(GAME_PLAN_PROGRESS_KEY) ?? '{}').completed).toEqual([first.id]);
    unmount();

    renderAt('/resources/game-plan');
    expect(screen.getByTestId('game-plan-progress')).toHaveTextContent(`1 of ${gamePlanSections.length}`);
    expect(screen.getByRole('link', { name: /start the plan/i })).toBeInTheDocument();
  });

  it('offers to continue where the reader left off', () => {
    window.localStorage.setItem(
      GAME_PLAN_PROGRESS_KEY,
      JSON.stringify({ completed: [], lastSection: 'running-plays' }),
    );
    renderAt('/resources/game-plan');
    expect(screen.getByRole('link', { name: 'Continue: Running Plays' })).toHaveAttribute(
      'href',
      '/resources/game-plan/running-plays',
    );
  });

  it('ignores stored progress for sections that no longer exist', () => {
    window.localStorage.setItem(
      GAME_PLAN_PROGRESS_KEY,
      JSON.stringify({ completed: ['retired-section', first.id], lastSection: 'retired-section' }),
    );
    renderAt('/resources/game-plan');
    expect(screen.getByTestId('game-plan-progress')).toHaveTextContent(`1 of ${gamePlanSections.length}`);
    expect(screen.queryByRole('link', { name: /^Continue:/ })).not.toBeInTheDocument();
  });

  it('finishes on the last section by returning to the overview', async () => {
    const user = userEvent.setup();
    renderAt(`/resources/game-plan/${last.id}`);

    await user.click(screen.getByRole('link', { name: /finish and see your progress/i }));
    expect(location()).toBe('/resources/game-plan');
    expect(screen.getByTestId('game-plan-progress')).toHaveTextContent(`1 of ${gamePlanSections.length}`);
  });

  it('renders every section on one page in the all view', () => {
    renderAt('/resources/game-plan/all');
    expect(screen.getByRole('heading', { level: 1, name: 'The full Game Plan' })).toBeInTheDocument();
    for (const section of gamePlanSections) {
      expect(screen.getByRole('heading', { level: 2, name: section.title })).toBeInTheDocument();
    }
  });

  it('renders inline formatting as elements, with external links opening safely', () => {
    renderAt('/resources/game-plan/conference-selection');
    const link = screen.getByRole('link', { name: /resume template/i });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByText('Who’s the Conference Organizer?').tagName).toBe('STRONG');
    expect(screen.queryByText(/\*\*/)).not.toBeInTheDocument();
  });
});
