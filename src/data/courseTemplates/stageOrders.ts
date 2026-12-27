// ABOUTME: Stage order for guided labs whose stored rows predate settings.guidedLesson.stageOrder.
// ABOUTME: Lets the shared progress strip render for already-seeded labs without rewriting live rows.

import { AI_GAME_LAB_STAGES } from './aiGameLab';

export const KNOWN_STAGE_ORDERS: Record<string, { id: string; title: string }[]> = {
  'ai-game-lab-gemini-to-antigravity': AI_GAME_LAB_STAGES.map(({ id, title }) => ({ id, title })),
};

/** Labs that are optional extras, for rows stored before settings.guidedLesson.optional existed. */
export const KNOWN_OPTIONAL_LABS = new Set(['ai-game-lab-gemini-to-antigravity']);
