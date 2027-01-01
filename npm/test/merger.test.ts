import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Document } from '../src/document.ts';
import { Ruby } from '../src/ecosystem/ruby.ts';
import { Merger } from '../src/merger.ts';
import { GEM, Workspace } from './helper.ts';

const RENDERED = '# neat\n\n## 1. Environment\n\n- Ruby 4.1.0\n\n## 2. Build\n\nBuild it.\n';

const workspace = new Workspace();

function merge(text: string, { add }: { add: boolean }): string {
  return new Merger({
    rendered: Document.parse(RENDERED),
    values: new Map([['description', 'Neat.'], ['environment', '- Ruby 4.1.0\n']]),
    ecosystems: [new Ruby({ repository: workspace.repository, directory: 'RubyGem' })],
    add,
  }).merge(text);
}

test('only facts change', () => {
  workspace.write(GEM);
  const text = '# Mine\n\n## 1. Environment\n\n- Ruby 3.4.1\n- Docker 29\n\nSee neat-tool-0.9.0.gem.\n';

  assert.equal(merge(text, { add: false }), text.replace('3.4.1', '4.1.0').replace('0.9.0', '1.2.0'));
});

test('a placeholder gives way to the answer', () => {
  assert.equal(merge('## Build\n\n_TODO: say how._\n', { add: false }), '## Build\n\nBuild it.\n');
});

test('missing sections are added on request', () => {
  assert.equal(
    merge('# Mine\n\n## 1. Build\n\nMine.\n', { add: true }),
    '# Mine\n\n## 1. Environment\n\n- Ruby 4.1.0\n\n## 2. Build\n\nMine.\n',
  );
});
