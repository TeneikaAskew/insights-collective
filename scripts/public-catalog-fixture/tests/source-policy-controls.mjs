import { catalogSourcePolicy } from './source-policy.mjs';

export function sourcePolicyControls(sources, say) {
  const support = 'e2e/public-catalog/support.ts';
  const helper = 'scripts/public-catalog-fixture/catalog-failure.mjs';
  const recovery = 'e2e/public-catalog/recovery.spec.ts';
  const mutations = [
    ['extra abort', recovery, '', "\nroute.abort('failed');"],
    ['response fulfillment', recovery, '', "\nroute.fulfill({ body: 'fake' });"],
    ['computed fulfillment', recovery, '', "\nroute['fulfill']({ body: 'fake' });"],
    ['extra routing', recovery, '', "\ncontext.route('**/*', handler);"],
    ['route removal', recovery, '', "\npage.unroute('**/*');"],
    ['fallback bypass', support, 'return route.fallback()', 'return route.continue()'],
    ['second fault', support, 'if (consumed) return route.fallback();', ''],
    ['wildcard target', support, 'page.route(admission.url, faultRoute)', "page.route('**/*', faultRoute)"],
    ['missing request claim', support, 'admission!.claim(route.request(), page.mainFrame());', ''],
    ['disabled page-error check', support, "expect(errors, 'no uncaught page errors').toEqual([])", 'void errors'],
    ['missing accounting', support, 'admission.verify(failedRequests, frozen.failed)', 'void frozen.failed'],
    ['identity bypass', helper, 'failedRequests[0] !== request', 'false'],
    ['loopback bypass', helper, "!['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname)", 'false'],
    ['provenance bypass', helper, 'chunks.length !== 1', 'false'],
  ];
  for (const file of Object.keys(sources).filter((p) => p.endsWith('.spec.ts'))) {
    mutations.push([`missing own-config ${file}`, file, 'test.skip(!UNDER_OWN_CONFIG, NOT_OWN_CONFIG_REASON);', '']);
  }
  for (const [name, file, from, to] of mutations) {
    const original = sources[file];
    const changed = from ? original.replace(from, to) : original + to;
    say(changed !== original && catalogSourcePolicy({ ...sources, [file]: changed }).length > 0, `source policy rejects ${name}`);
  }
  say(catalogSourcePolicy({ ...sources, 'e2e/public-catalog/unguarded.test.ts': 'test("unguarded", () => {});' }).length > 0,
    'source policy rejects a newly collected test');
}
