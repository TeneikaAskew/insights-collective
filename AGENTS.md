<!-- ABOUTME: Project-specific interface maintenance rules. -->
<!-- ABOUTME: Keeps admin view state consistent with refreshed course data. -->

# Admin interface
- Keep the selected admin course as an ID and derive its details from the current course list, so publish/unpublish refreshes cannot leave stale actions.
- Keep admin sidebar minimization in layout-local state, with named icon links and an accessible expand control; mobile retains its scrolling navigation.