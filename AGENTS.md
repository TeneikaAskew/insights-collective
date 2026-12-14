<!-- ABOUTME: Project-specific interface maintenance rules. -->
<!-- ABOUTME: Keeps admin view state consistent with refreshed course data. -->

# Admin interface
- Keep the selected admin course as an ID and derive its details from the current course list, so publish/unpublish refreshes cannot leave stale actions.
- Keep admin sidebar minimization in layout-local state; selecting a desktop menu link collapses it, while the bottom control restores it and mobile retains its scrolling navigation.
- Use the shared course publication guard for admin and builder publishing; check both primary ownership and course instructor assignments so either legitimate assignment satisfies readiness.
- Keep Preview independent of publication; use the shared title-specific confirmation control for admin Publish and Unpublish actions.
- Guided settings writes must match both the loaded updated_at and settings JSON in the UPDATE, return the stored row, and fail on zero rows; use the existing timestamp trigger to serialize concurrent writers without changing RLS.
- Resolve HBCU bonus availability from readable hosted course/module/content rows; allow unpublished records only in the authorized editing outline, never student preview.