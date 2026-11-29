# Release verification (read-only status report, nothing to build)

There are no changes to make. Skip or approve this card; neither one publishes anything.

## Domain
Source: `domain_status--check_domain_status(domain="insightscollective.org")`
- `status: "connected"`, `meaning: "The domain's routing setup has converged."`, `in_state_for: "40d7h"`, `primary: true`, `next_step: "none"`
- The A record has `expected = observed = 185.158.133.1` with `state: "ok"`. Nameserver delegation is `ok`. `project_published: true`
- This tool only shows domains connected to this project, so the domain belongs to this project. No HTTP check of the live site was run, and TLS (DCV) was not checked.

## Published deployment
Source: `publish_settings--get_publish_settings`
- `published_at: 2026-11-25T02:23:27.351554Z`, `effective_publish_visibility: public`
- `has_unpublished_changes: true`, which means the live site is older than the latest saved version.
- I have no read access to a deployment ID or to the source commit SHA of the live site. No available tool returns either one.

## Revision 52b7211da4609d1239584f14f75f88a9e9f9d19b
Source: `git log -1` (read-only)
- It is a commit with timestamp `2026-11-29T11:01:27-05:00` (16:01 UTC), "Keep the course catalog usable after a route-load failure (#216)". It is also the current HEAD.
- It was made after `published_at`, and `has_unpublished_changes: true`. So it is not on the live site.

## Security status
Source: `security--get_scan_results`
- No scan is linked to this commit, so it has no security status of its own.
- `agent_security_v2.completion_status: "complete"`. This includes Warning-level findings, for example the prompt steering issue in `assistant-ai`.
- Older scanners (`timestamp` 2026-04-12, `up_to_date: true`) show these counts: agent_security 2 error / 4 warn / 2 info, supabase 1 error / 4 warn / 1 info, supabase_lov 2 error, connector 0.
