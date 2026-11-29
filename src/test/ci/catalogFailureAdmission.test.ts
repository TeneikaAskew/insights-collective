import { describe, expect, it } from 'vitest';
import { catalogFailureAdmission } from '../../../scripts/public-catalog-fixture/catalog-failure.mjs';
const origin = 'http://127.0.0.1:8080';
const path = '/assets/CourseList-abc.js';
const prov = { files: { [path.slice(1)]: 'a'.repeat(64) } };
const frame = {};
const request = (overrides = {}) => ({ url: () => origin + path, method: () => 'GET', resourceType: () => 'script', frame: () => frame, ...overrides });
describe('one exact test-owned catalog failure', () => {
  it('accepts only the claimed request and exact recorded failed path', () => {
    const a = catalogFailureAdmission(origin, prov); const r = request();
    a.claim(r, frame); expect(() => a.verify([r], [path])).not.toThrow();
  });
  it.each(['https://production.example', 'http://127.0.0.1:8080/path', 'http://user@localhost'])('refuses non-owned origin %s', (url) => {
    expect(() => catalogFailureAdmission(url, prov)).toThrow();
  });
  it.each([{}, { 'assets/CourseList-abc.js': 'bad' }, { ...prov.files, 'assets/CourseList-def.js': 'b'.repeat(64) }])('refuses missing, malformed or ambiguous provenance', (files) => {
    expect(() => catalogFailureAdmission(origin, { files })).toThrow();
  });
  it.each([{ url: () => 'http://localhost:9999' + path }, { method: () => 'POST' }, { resourceType: () => 'document' }, { frame: () => ({}) }])('refuses a different request boundary', (overrides) => {
    expect(() => catalogFailureAdmission(origin, prov).claim(request(overrides), frame)).toThrow();
  });
  it('refuses a second claim, even of the same object', () => {
    const a = catalogFailureAdmission(origin, prov); const r = request(); a.claim(r, frame);
    expect(() => a.claim(r, frame)).toThrow();
  });
  it('refuses an unconsumed admission', () => expect(() => catalogFailureAdmission(origin, prov).verify([], [])).toThrow());
  it('refuses another request identity, additional failures, wrong paths and absent failures', () => {
    const a = catalogFailureAdmission(origin, prov); const r = request(); a.claim(r, frame);
    for (const [requests, paths] of [[[request()], [path]], [[r, request()], [path, path]], [[r], ['/other.js']], [[], []]]) {
      expect(() => a.verify(requests, paths)).toThrow();
    }
  });
});
