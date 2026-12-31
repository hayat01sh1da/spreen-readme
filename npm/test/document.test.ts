import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Document } from '../src/document.ts';

const TEXT = '# A\n\n[b](#1-usage)\n\n## 1. Usage\n\n### 1-1. C\n\n[c](#1-1-c)\n\n```\n## code\n```\n';

test('only headings outside of code split the text', () => {
  const document = Document.parse(TEXT);

  assert.deepEqual(document.sections.map(({ heading }) => heading), ['## 1. Usage\n']);
  assert.equal(document.toString(), TEXT);
  assert.ok(document.isNumbered);
});

test('links follow the numbers', () => {
  const document = Document.parse(TEXT);
  document.sections.unshift({ heading: '## Setup\n', body: '\n' });
  document.renumber(true);

  assert.equal(document.toString(), TEXT.replace('## 1. ', '## 1. Setup\n\n## 2. ').replace('### 1-1', '### 2-1')
    .replace('#1-usage', '#2-usage').replace('#1-1-c', '#2-1-c'));
});

test('a section is found by its purpose', () => {
  const document = Document.parse(TEXT);

  assert.equal(document.find('## 4. Execution'), document.sections[0]);
  assert.equal(document.find('## Contact'), undefined);
});

test('unfinished links are quick', { timeout: 5_000 }, () => {
  const document = Document.parse(`## 2. A\n\n${'](#!'.repeat(50_000)}\n`);
  document.renumber(true);

  assert.equal(document.sections[0]?.heading, '## 1. A\n');
});
