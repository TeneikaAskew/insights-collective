// ABOUTME: Functions the app calls when present but that are not installed yet answer "not found" in the test double,
// ABOUTME: as the live API does, and may not linger on that list once the installed-function list names them.
import { beforeEach, expect, it } from 'vitest';
import DB_FUNCTIONS from '@/test/fixtures/db-functions.json';
import { mockSupabaseClient, resetSupabaseMock, RPCS_AWAITING_INSTALL } from '@/test/mocks/supabase';

beforeEach(() => resetSupabaseMock());

it('answers a not-yet-installed function with the API\'s function-not-found error', async () => {
  for (const name of RPCS_AWAITING_INSTALL) {
    const answer = await mockSupabaseClient.rpc(name);
    expect(answer).toMatchObject({ data: null, error: { code: 'PGRST202' } });
  }
});
it('lists no function that the database already has', () => {
  expect(RPCS_AWAITING_INSTALL.filter((name) => (DB_FUNCTIONS as string[]).includes(name))).toEqual([]);
});
it('still rejects a name that is neither installed nor awaited', async () => {
  await expect(mockSupabaseClient.rpc('catalog_ready_courses')).rejects.toThrow(/no such function/);
});
