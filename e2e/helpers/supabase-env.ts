// ABOUTME: Single source of truth for E2E Supabase endpoints, role credentials, and REST sign-in.
// ABOUTME: Reads VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY / VITE_SUPABASE_ANON_KEY from
// ABOUTME: the environment so specs run against both isolated local stacks and hosted Supabase projects.

export const SUPABASE_URL =
  process.env.VITE_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  'https://siuqvhscuiycvdrtiqsh.supabase.co';

export const SUPABASE_ANON_KEY =
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNpdXF2aHNjdWl5Y3ZkcnRpcXNoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDQyMDU0MTUsImV4cCI6MjA1OTc4MTQxNX0.CbAWzKbUfbqYKAZr93jAQm8z8chbNoTe0EnK-E_4u9w';

export const E2E_DEFAULT_EMAILS = {
  admin: 'e2e-admin@insightscollective.org',
  instructor: 'e2e-instructor@insightscollective.org',
  member: 'e2e-member@insightscollective.org',
  journeys: 'e2e-journeys@insightscollective.org',
} as const;

export type E2ERole = keyof typeof E2E_DEFAULT_EMAILS;

export function getRoleCredentials(role: E2ERole): { email: string; password: string } {
  const upper = role.toUpperCase();
  const email = process.env[`E2E_${upper}_EMAIL`] || E2E_DEFAULT_EMAILS[role];
  const password = process.env[`E2E_${upper}_PASSWORD`] || process.env.E2E_TEST_PASSWORD || '';
  return { email, password };
}

export function supabaseHeaders(token: string, prefer?: string): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
  if (prefer) headers.Prefer = prefer;
  return headers;
}

export async function signInWithPassword(
  email: string,
  password: string,
): Promise<{ accessToken: string; userId: string }> {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SUPABASE_ANON_KEY },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    throw new Error(`sign-in failed for ${email}: ${await res.text()}`);
  }
  const body = (await res.json()) as { access_token: string; user?: { id?: string } };
  if (!body.access_token || !body.user?.id) {
    throw new Error(`sign-in response for ${email} missing access_token or user.id`);
  }
  return { accessToken: body.access_token, userId: body.user.id };
}

export async function signInRole(role: E2ERole): Promise<{ accessToken: string; userId: string }> {
  const { email, password } = getRoleCredentials(role);
  if (!password) {
    throw new Error(
      `Missing password for ${role} (set E2E_${role.toUpperCase()}_PASSWORD or E2E_TEST_PASSWORD)`,
    );
  }
  return signInWithPassword(email, password);
}
