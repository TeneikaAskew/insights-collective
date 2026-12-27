// ABOUTME: "The Game Plan" conference networking guide as an interactive, section by section reader.
// ABOUTME: Overview at /resources/game-plan, one section per /resources/game-plan/:sectionId, all on one page at /all.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, NavLink, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Circle,
  Download,
  FileText,
  ListChecks,
  RotateCcw,
} from 'lucide-react';
import AppLayout from '@/components/layout/AppLayout';
import PageSeo, { SITE_NAME, SITE_URL } from '@/components/seo/PageSeo';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import GamePlanBlocks, { GAME_PLAN_GOLD, GAME_PLAN_PURPLE } from '@/components/game-plan/GamePlanBlocks';
import { useGamePlanProgress } from '@/hooks/useGamePlanProgress';
import { cn } from '@/lib/utils';
import {
  GAME_PLAN_PATH,
  GAME_PLAN_PDF,
  GAME_PLAN_WORKSHEET,
  GamePlanSection,
  findGamePlanSection,
  gamePlanChapters,
  gamePlanIntro,
  gamePlanSectionPath,
  gamePlanSections,
  gamePlanTagline,
  gamePlanTitle,
} from '@/data/gamePlan';

const ALL_VIEW = 'all';
const SECTION_IDS = gamePlanSections.map((section) => section.id);
const chapterOf = (section: GamePlanSection) => gamePlanChapters.find((chapter) => chapter.id === section.chapterId);
const chapterNumber = (chapterId: string) => gamePlanChapters.findIndex((chapter) => chapter.id === chapterId) + 1;

type ProgressApi = ReturnType<typeof useGamePlanProgress>;

/**
 * Arrow keys flip pages only when nothing else wants them: not while typing in a
 * field, and not inside a focusable scroll region (the wide tables), where Left
 * and Right scroll the hidden columns into view.
 */
const ownsArrowKeys = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) ||
    target.closest('[data-arrow-scroll]') !== null);

const DownloadActions: React.FC<{ compact?: boolean }> = ({ compact }) => (
  <div className="flex flex-wrap gap-2">
    <Button asChild size={compact ? 'sm' : 'default'} className="gap-2">
      <a href={GAME_PLAN_PDF} download="The-Game-Plan.pdf" data-testid="game-plan-download">
        <Download className="h-4 w-4" />
        Download PDF
      </a>
    </Button>
    <Button asChild variant="outline" size={compact ? 'sm' : 'default'} className="gap-2">
      <a href={GAME_PLAN_WORKSHEET} target="_blank" rel="noopener noreferrer">
        <FileText className="h-4 w-4" />
        Open the worksheet
      </a>
    </Button>
  </div>
);

const SectionNav: React.FC<{ progress: ProgressApi; onNavigate?: () => void }> = ({ progress, onNavigate }) => (
  <nav aria-label="Game Plan sections" className="space-y-5">
    <NavLink
      to={GAME_PLAN_PATH}
      end
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-2 rounded-md px-2 py-1.5 text-sm font-medium hover:bg-muted',
          isActive && 'bg-muted text-primary',
        )
      }
    >
      <BookOpen className="h-4 w-4" aria-hidden />
      Overview
    </NavLink>
    {gamePlanChapters.map((chapter, c) => (
      <div key={chapter.id} className="space-y-1">
        <p className={cn('px-2 text-xs font-bold uppercase tracking-wide', GAME_PLAN_GOLD)}>
          {c + 1}. {chapter.title}
        </p>
        <ul className="space-y-0.5">
          {gamePlanSections
            .filter((section) => section.chapterId === chapter.id)
            .map((section) => {
              const done = progress.isComplete(section.id);
              return (
                <li key={section.id}>
                  <NavLink
                    to={gamePlanSectionPath(section.id)}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(
                        'flex items-start gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted',
                        isActive && 'bg-muted font-semibold text-primary',
                      )
                    }
                  >
                    {done ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-ss-good" aria-label="Done" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                    )}
                    <span>{section.title}</span>
                  </NavLink>
                </li>
              );
            })}
        </ul>
      </div>
    ))}
    <NavLink
      to={gamePlanSectionPath(ALL_VIEW)}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-2 rounded-md px-2 py-1.5 text-sm font-medium hover:bg-muted',
          isActive && 'bg-muted text-primary',
        )
      }
    >
      <ListChecks className="h-4 w-4" aria-hidden />
      Read it all on one page
    </NavLink>
  </nav>
);

const ProgressSummary: React.FC<{ progress: ProgressApi }> = ({ progress }) => {
  const total = gamePlanSections.length;
  const pct = Math.round((progress.completedCount / total) * 100);
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium" data-testid="game-plan-progress">
          {progress.completedCount} of {total} sections done
        </span>
        {progress.completedCount > 0 && (
          <button
            type="button"
            onClick={progress.reset}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="h-3 w-3" aria-hidden />
            Reset
          </button>
        )}
      </div>
      <Progress value={pct} aria-label={`${pct}% of the Game Plan done`} />
    </div>
  );
};

const Overview: React.FC<{ progress: ProgressApi }> = ({ progress }) => {
  const resume = findGamePlanSection(progress.lastSection);
  const first = gamePlanSections[0];
  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <p className="text-lg leading-relaxed">{gamePlanIntro}</p>
        <p className="text-muted-foreground">
          Go through it section by section and check each one off as you finish it. Your progress is saved in this
          browser. Prefer paper? Download the PDF.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="lg" className="gap-2">
            <Link to={gamePlanSectionPath(first.id)}>
              Start the plan
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          {resume && resume.id !== first.id && (
            <Button asChild size="lg" variant="outline" className="gap-2">
              <Link to={gamePlanSectionPath(resume.id)}>Continue: {resume.title}</Link>
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {gamePlanChapters.map((chapter, c) => {
          const sections = gamePlanSections.filter((section) => section.chapterId === chapter.id);
          const done = sections.filter((section) => progress.isComplete(section.id)).length;
          return (
            <section key={chapter.id} className="rounded-lg border bg-card p-5 space-y-3" aria-labelledby={`chapter-${chapter.id}`}>
              <div className="flex items-baseline justify-between gap-2">
                <h2 id={`chapter-${chapter.id}`} className={cn('text-xl font-bold', GAME_PLAN_GOLD)}>
                  {c + 1}. {chapter.title}
                </h2>
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  {done}/{sections.length} done
                </span>
              </div>
              <p className="text-sm text-muted-foreground">{chapter.summary}</p>
              <ul className="space-y-1">
                {sections.map((section) => (
                  <li key={section.id}>
                    <Link
                      to={gamePlanSectionPath(section.id)}
                      className={cn('inline-flex items-center gap-2 text-sm hover:underline', GAME_PLAN_PURPLE)}
                    >
                      {progress.isComplete(section.id) ? (
                        <CheckCircle2 className="h-4 w-4 text-ss-good" aria-label="Done" />
                      ) : (
                        <Circle className="h-4 w-4 text-muted-foreground" aria-hidden />
                      )}
                      {section.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
};

const SectionHeading: React.FC<{ section: GamePlanSection; as: 'h1' | 'h2'; id: string }> = ({
  section,
  as: Tag,
  id,
}) => {
  const chapter = chapterOf(section);
  return (
    <header className="space-y-1">
      <p className={cn('text-sm font-bold uppercase tracking-wide', GAME_PLAN_GOLD)}>
        Chapter {chapterNumber(section.chapterId)}: {chapter?.title}
        {section.eyebrow && <span className="text-muted-foreground"> · {section.eyebrow}</span>}
      </p>
      <Tag id={id} tabIndex={-1} className={cn('text-2xl md:text-3xl font-bold tracking-tight outline-none', GAME_PLAN_PURPLE)}>
        {section.title}
      </Tag>
    </header>
  );
};

const SectionView: React.FC<{ section: GamePlanSection; progress: ProgressApi }> = ({ section, progress }) => {
  const navigate = useNavigate();
  const index = SECTION_IDS.indexOf(section.id);
  const prev = gamePlanSections[index - 1];
  const next = gamePlanSections[index + 1];
  const done = progress.isComplete(section.id);
  const { visit } = progress;

  useEffect(() => {
    visit(section.id);
  }, [section.id, visit]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || ownsArrowKeys(event.target)) return;
      if (event.key === 'ArrowRight' && next) navigate(gamePlanSectionPath(next.id));
      if (event.key === 'ArrowLeft' && prev) navigate(gamePlanSectionPath(prev.id));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate, next, prev]);

  return (
    <article className="space-y-6" aria-labelledby={`section-${section.id}`}>
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground" data-testid="game-plan-position">
          Section {index + 1} of {gamePlanSections.length}
        </p>
        <Progress value={((index + 1) / gamePlanSections.length) * 100} className="h-1" aria-hidden />
      </div>
      <SectionHeading section={section} as="h1" id={`section-${section.id}`} />

      <GamePlanBlocks blocks={section.blocks} />

      <div className="flex items-center gap-3 rounded-lg border bg-muted/40 p-4">
        <Checkbox
          id={`done-${section.id}`}
          checked={done}
          onCheckedChange={(value) => progress.setComplete(section.id, value === true)}
        />
        <label htmlFor={`done-${section.id}`} className="text-sm font-medium cursor-pointer">
          {done ? 'Done. Nice work!' : 'Mark this section as done'}
        </label>
      </div>

      <nav aria-label="Previous and next section" className="grid gap-3 sm:grid-cols-2">
        {prev ? (
          <Link
            to={gamePlanSectionPath(prev.id)}
            rel="prev"
            className="group flex items-center gap-3 rounded-lg border p-4 hover:border-primary"
          >
            <ArrowLeft className="h-5 w-5 shrink-0 text-primary" aria-hidden />
            <span>
              <span className="block text-xs text-muted-foreground">Previous</span>
              <span className="block font-semibold">{prev.title}</span>
            </span>
          </Link>
        ) : (
          <Link to={GAME_PLAN_PATH} className="group flex items-center gap-3 rounded-lg border p-4 hover:border-primary">
            <ArrowLeft className="h-5 w-5 shrink-0 text-primary" aria-hidden />
            <span>
              <span className="block text-xs text-muted-foreground">Back to</span>
              <span className="block font-semibold">Overview</span>
            </span>
          </Link>
        )}
        {next ? (
          <Link
            to={gamePlanSectionPath(next.id)}
            rel="next"
            onClick={() => progress.setComplete(section.id, true)}
            className="group flex items-center justify-end gap-3 rounded-lg border p-4 text-right hover:border-primary sm:col-start-2"
          >
            <span>
              <span className="block text-xs text-muted-foreground">Next</span>
              <span className="block font-semibold">{next.title}</span>
            </span>
            <ArrowRight className="h-5 w-5 shrink-0 text-primary" aria-hidden />
          </Link>
        ) : (
          <Link
            to={GAME_PLAN_PATH}
            onClick={() => progress.setComplete(section.id, true)}
            className="group flex items-center justify-end gap-3 rounded-lg border p-4 text-right hover:border-primary sm:col-start-2"
          >
            <span>
              <span className="block text-xs text-muted-foreground">You made it!</span>
              <span className="block font-semibold">Finish and see your progress</span>
            </span>
            <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" aria-hidden />
          </Link>
        )}
      </nav>
      <p className="hidden md:block text-xs text-muted-foreground text-center">
        Tip: use the left and right arrow keys to move between sections.
      </p>
    </article>
  );
};

const AllSections: React.FC = () => (
  <div className="space-y-12">
    <p className="text-muted-foreground">Every section of the guide on one page, for reading straight through.</p>
    {gamePlanSections.map((section) => (
      <section key={section.id} aria-labelledby={`all-${section.id}`} className="space-y-6 scroll-mt-4">
        <SectionHeading section={section} as="h2" id={`all-${section.id}`} />
        <GamePlanBlocks blocks={section.blocks} />
        <Link to={gamePlanSectionPath(section.id)} className="inline-block text-sm text-primary hover:underline">
          Open this section on its own
        </Link>
      </section>
    ))}
  </div>
);

const GamePlan: React.FC = () => {
  const { sectionId } = useParams<{ sectionId?: string }>();
  const progress = useGamePlanProgress(SECTION_IDS);
  const [navOpen, setNavOpen] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const shownSection = useRef(sectionId);

  // Moving to another section is a new "page": bring the top of it into view and
  // put focus on its title, as a full page load would. The first render is left
  // alone so a deep link still opens on the guide's header and contents.
  useEffect(() => {
    if (shownSection.current === sectionId) return;
    shownSection.current = sectionId;
    const content = contentRef.current;
    if (!content) return;
    content.scrollIntoView?.({ block: 'start' });
    content.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
  }, [sectionId]);

  const isAll = sectionId === ALL_VIEW;
  const section = findGamePlanSection(sectionId);

  const seo = useMemo(() => {
    const path = sectionId ? gamePlanSectionPath(sectionId) : GAME_PLAN_PATH;
    const title = section
      ? `${section.title}: The Game Plan conference networking guide | ${SITE_NAME}`
      : `The Game Plan: a conference networking guide | ${SITE_NAME}`;
    const description = section
      ? `${section.title}, from Teneika Askew's Game Plan: a step by step guide to connecting, cultivating relationships and competing at career conferences.`
      : 'A free, interactive guide to conference networking: choose the right conference, build your profile and elevator spiel, research target companies, and work the career fair with a plan. Downloadable as a PDF.';
    const crumbs = [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Resources', item: `${SITE_URL}/resources` },
      { '@type': 'ListItem', position: 3, name: 'The Game Plan', item: `${SITE_URL}${GAME_PLAN_PATH}` },
      ...(section ? [{ '@type': 'ListItem', position: 4, name: section.title, item: `${SITE_URL}${path}` }] : []),
    ];
    return {
      path,
      title,
      description,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: section ? `${section.title} (The Game Plan)` : 'The Game Plan: Connect, Cultivate, Compete',
          description,
          url: `${SITE_URL}${path}`,
          author: { '@type': 'Person', name: 'Teneika Askew' },
          publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
        },
        { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs },
      ],
    };
  }, [section, sectionId]);

  if (sectionId && !isAll && !section) {
    return <Navigate to={GAME_PLAN_PATH} replace />;
  }

  const onOverview = !sectionId;

  return (
    <AppLayout>
      <PageSeo title={seo.title} description={seo.description} path={seo.path} type="article" jsonLd={seo.jsonLd} />

      <div className="container mx-auto max-w-6xl px-4 py-6 md:py-8 space-y-6">
        <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
          <Link to="/resources" className="hover:underline">
            Resources
          </Link>
          <span aria-hidden> / </span>
          {onOverview ? (
            <span aria-current="page">The Game Plan</span>
          ) : (
            <Link to={GAME_PLAN_PATH} className="hover:underline">
              The Game Plan
            </Link>
          )}
        </nav>

        <header
          className={cn(
            'flex flex-col gap-4 rounded-xl border bg-gradient-to-br from-[#fce5cd]/70 to-background p-5 md:flex-row md:items-end md:justify-between dark:from-[#5c3a14]/40',
            onOverview ? 'md:p-8' : 'md:p-5',
          )}
        >
          <div className="space-y-1">
            {onOverview ? (
              <h1 className={cn('text-4xl md:text-5xl font-extrabold tracking-tight', GAME_PLAN_GOLD)}>{gamePlanTitle}</h1>
            ) : (
              <p className={cn('text-2xl font-extrabold tracking-tight', GAME_PLAN_GOLD)}>{gamePlanTitle}</p>
            )}
            <p className="font-medium">{gamePlanTagline}</p>
            <p className="text-sm text-muted-foreground">By Teneika Askew</p>
          </div>
          <DownloadActions compact={!onOverview} />
        </header>

        <div className="grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
          <aside className="lg:sticky lg:top-4 lg:self-start space-y-4">
            <div className="rounded-lg border p-4">
              <ProgressSummary progress={progress} />
            </div>
            <div className="hidden lg:block lg:max-h-[calc(100vh-12rem)] lg:overflow-y-auto pr-1">
              <SectionNav progress={progress} />
            </div>
            <Collapsible open={navOpen} onOpenChange={setNavOpen} className="lg:hidden rounded-lg border">
              <CollapsibleTrigger asChild>
                <button type="button" className="flex w-full items-center justify-between p-4 text-sm font-semibold">
                  All sections
                  <ChevronDown className={cn('h-4 w-4 transition-transform', navOpen && 'rotate-180')} aria-hidden />
                </button>
              </CollapsibleTrigger>
              <CollapsibleContent className="px-2 pb-4">
                <SectionNav progress={progress} onNavigate={() => setNavOpen(false)} />
              </CollapsibleContent>
            </Collapsible>
          </aside>

          <div ref={contentRef} className="min-w-0 scroll-mt-4">
            {onOverview && <Overview progress={progress} />}
            {isAll && (
              <>
                <h1 className={cn('mb-4 text-3xl font-bold tracking-tight', GAME_PLAN_PURPLE)}>The full Game Plan</h1>
                <AllSections />
              </>
            )}
            {section && <SectionView key={section.id} section={section} progress={progress} />}
          </div>
        </div>
      </div>
    </AppLayout>
  );
};

export default GamePlan;
