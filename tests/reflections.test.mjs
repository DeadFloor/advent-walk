import test from 'node:test';
import assert from 'node:assert/strict';
import { gather, toPlainText } from '../js/reflections.js';
import { GROUPS } from '../js/content.js';

test('gathers stops in walk order and skips empty ones', () => {
  const g = gather({ CGS: 'c', SJVS: 'a', SPP: '   \n' });
  assert.deepEqual(g.map(e => e.id), ['SJVS', 'CGS']);
});
test('nothing written gives nothing', () => {
  assert.deepEqual(gather({}), []);
  assert.equal(toPlainText({ SJVS: ' ' }), '');
});
test('plain text has stop name, questions, then notes with line breaks kept', () => {
  const t = toPlainText({ SJVS: 'line one\nline two', CGS: 'quiet' });
  assert.ok(t.indexOf('St Joseph') < t.indexOf(GROUPS.SJVS.questions[0].text));
  assert.ok(t.indexOf(GROUPS.SJVS.questions[2].text) < t.indexOf('line one\nline two'));
  assert.ok(t.indexOf('line two') < t.indexOf('Cathedral of the Good Shepherd'));
  assert.ok(!t.includes('Sts Peter'));
});
