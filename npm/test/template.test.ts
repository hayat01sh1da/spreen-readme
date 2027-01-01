import assert from 'node:assert/strict';
import { test } from 'node:test';
import { render } from '../src/template.ts';

const TEXT = '# {{name}}\n\n## 1. Setup\n\n{{setup}}\n\n## 2. Contact\n\nAsk {{contact}}, keep ${{ secrets.TOKEN }}.\n';

test('variables are filled', () => {
  assert.equal(
    render({ template: TEXT, values: new Map([['name', 'neat'], ['setup', 'Run it.\n']]) }).toString(),
    '# neat\n\n## 1. Setup\n\nRun it.\n\n## 2. Contact\n\nAsk _TODO: contact._, keep ${{ secrets.TOKEN }}.\n',
  );
});

test('empty sections are left out', () => {
  assert.equal(
    render({ template: TEXT, values: new Map([['name', 'neat'], ['setup', ''], ['contact', 'me']]) }).toString(),
    '# neat\n\n## 1. Contact\n\nAsk me, keep ${{ secrets.TOKEN }}.\n',
  );
});
