import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import { CommandWorkspace } from './command.ts';

const TEMPLATE = `# {{name}}

## 1. Setup

{{installation}}

## 2. Action

{{action}}

## 3. Contact

Ask {{contact}} and keep \${{ secrets.TOKEN }}.
`;

const workspace = new CommandWorkspace();
let directory = '';
let template = '';

before(() => {
  directory = mkdtempSync(join(tmpdir(), 'spreen-readme-template-'));
  template = join(directory, 'template.md');
  writeFileSync(template, TEMPLATE);
});

after(() => { rmSync(directory, { recursive: true, force: true }); });

beforeEach(() => { workspace.write({ 'requirements.txt': 'pytest\n' }); });

test('variables are filled and empty sections left out', () => {
  workspace.update('--template', template);

  assert.equal(workspace.read(), `# neat-tool

## 1. Setup

\`\`\`command
$ pip install -r requirements.txt
\`\`\`

## 2. Contact

Ask _TODO: contact._ and keep \${{ secrets.TOKEN }}.
`);
});

test('missing sections are added and links follow', () => {
  workspace.write({
    'README.md': '# Mine\n\nSee [usage](#1-usage) and [b](#1-1-b).\n\n## 1. Usage\n\n### 1-1. B\n\nText\n\n' +
      '## 2. Contact\n\nMe\n',
  });
  workspace.update('--template', template);

  assert.deepEqual(workspace.read().match(/^##.*/gm), ['## 1. Setup', '## 2. Usage', '### 2-1. B', '## 3. Contact']);
  assert.ok(workspace.read().includes('See [usage](#2-usage) and [b](#2-1-b).'));
  assert.ok(workspace.read().includes('## 3. Contact\n\nMe\n'));
});

test('the action section lists the inputs', () => {
  workspace.write({
    'action.yml': 'name: Neat\ninputs:\n  mode:\n    description: >-\n      How to\n      tidy | clean\n' +
      "    required: true\n  depth:\n    description: 'Levels'\n    default: '2'\nruns:\n",
  });
  workspace.update('--template', template);

  assert.ok(workspace.read().includes('- uses: me/neat-tool@v1\n  with:\n    mode: # required\n'));
  assert.ok(workspace.read().includes('|`mode` |- |How to tidy &#124; clean |\n|`depth` |`2` |Levels |\n'));
});

test('a missing template is an error', () => {
  assert.deepEqual(workspace.update('--template', 'nowhere.md'), {
    status: 1, out: '', err: 'Template `nowhere.md` does not exist\n',
  });
});
