import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isPlaceholder, placeholderFor, placeholdersIn } from '../src/placeholder.ts';

test('placeholders are found in text', () => {
  const text = `A ${placeholderFor('say `a_b`.')} and _TODO: open\n_TODO: b._\n`;

  assert.deepEqual(placeholdersIn(text), ['_TODO: say `a_b`._', '_TODO: b._']);
});

test('text of placeholders only', () => {
  assert.ok(isPlaceholder('\n_TODO: a._\n\n_TODO: b._\n'));
  assert.ok(!isPlaceholder('- _TODO: a._\n'));
});

test('unfinished placeholders are quick', { timeout: 5_000 }, () => {
  assert.deepEqual(placeholdersIn('_TODO: '.repeat(50_000)), []);
});
