// Test-owned fault injection only. The response recorder remains unchanged: the
// fixture must account for the exact failed Request identity as well as its path.
export function catalogFailureAdmission(appOrigin, prov) {
  const origin = new URL(appOrigin);
  if (origin.protocol !== 'http:' || !['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname)
      || origin.origin !== appOrigin || origin.username || origin.password) throw new Error('CATALOG_FAULT_TARGET');
  const chunks = Object.keys(prov.files).filter((p) => /^assets\/CourseList-[A-Za-z0-9_-]+\.js$/.test(p));
  if (chunks.length !== 1 || !/^[a-f0-9]{64}$/.test(prov.files[chunks[0]])) throw new Error('CATALOG_FAULT_PROVENANCE');
  const path = `/${chunks[0]}`;
  const url = `${appOrigin}${path}`;
  let request = null;
  return {
    url,
    claim(req, mainFrame) {
      if (request || req.url() !== url || req.method() !== 'GET' || req.resourceType() !== 'script'
          || req.frame() !== mainFrame) throw new Error('CATALOG_FAULT_REQUEST');
      request = req;
    },
    verify(failedRequests, failedPaths) {
      if (!request || failedRequests.length !== 1 || failedRequests[0] !== request
          || failedPaths.length !== 1 || failedPaths[0] !== path) throw new Error('CATALOG_FAULT_ACCOUNTING');
    },
  };
}
