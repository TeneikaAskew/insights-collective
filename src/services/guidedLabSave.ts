// ABOUTME: Atomic, row-scoped compare-and-swap for guided lesson settings.
// ABOUTME: Uses the existing updated_at trigger and JSON baseline; never writes an unknown version.
import { supabase } from '@/integrations/supabase/client';

export interface GuidedSettingsRow {
  id: string;
  settings: Record<string, any>;
  updated_at: string | null;
}
export type GuidedSaveResult = { ok: true; row: GuidedSettingsRow } | { ok: false; error: string };
export const GUIDED_SAVE_CONFLICT = 'This stage was changed somewhere else since you opened it. Reload the page to get the latest version before saving.';

export async function saveGuidedSettings(
  id: string,
  baseline: Record<string, any>,
  expectedVersion: string | null | undefined,
  settings: Record<string, any>,
): Promise<GuidedSaveResult> {
  if (expectedVersion === undefined) return { ok: false, error: 'This lesson’s saved version is unknown. Reload before saving.' };
  try {
    // Both predicates are evaluated inside the UPDATE, including after waiting for another writer's row lock.
    // The existing BEFORE UPDATE trigger advances updated_at; no migration or privileges are needed.
    let query = supabase.from('content_items').update({ settings } as any).eq('id', id).eq('settings', JSON.stringify(baseline));
    query = expectedVersion === null ? query.is('updated_at', null) : query.eq('updated_at', expectedVersion);
    const { data, error } = await query.select('id, settings, updated_at').maybeSingle();
    if (error) return { ok: false, error: `Lab stage not saved: ${error.message}` };
    if (data) return { ok: true, row: data as GuidedSettingsRow };
    // This read diagnoses a rejected write; it never authorizes a later unconditional update.
    const current = await supabase.from('content_items').select('id, settings, updated_at').eq('id', id).maybeSingle();
    if (current.error || !current.data) return { ok: false, error: 'Could not save the lab stage. The lesson is missing or you no longer have access.' };
    if (current.data.updated_at !== expectedVersion || JSON.stringify(current.data.settings) !== JSON.stringify(baseline)) {
      return { ok: false, error: GUIDED_SAVE_CONFLICT };
    }
    return { ok: false, error: 'Could not save the lab stage. The server changed no rows; check that you can edit this course.' };
  } catch {
    return { ok: false, error: 'Could not confirm the lab stage save. Reload to check the stored version before trying again.' };
  }
}