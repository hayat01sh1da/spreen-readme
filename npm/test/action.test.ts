import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Action } from '../src/action.ts';
import { Workspace } from './helper.ts';

const ACTION = `name: Neat
inputs:
  mode:
    description: >-
      Do \`a|b\`
      or c \\| d
    required: true
  depth:
    description: 'Levels'
    default: 'x|y'
runs:
`;

const workspace = new Workspace();

test('the inputs become a table', () => {
  workspace.write({ 'action.yml': ACTION });

  assert.equal(new Action(workspace.repository).section, `\`\`\`yaml
- uses: me/neat-tool@v1
  with:
    mode: # required
\`\`\`

|Input |Default |Description |
|:-|:-|:-|
|\`mode\` |- |Do <code>a&#124;b</code> or c &#124; d |
|\`depth\` |<code>x&#124;y</code> |Levels |
`);
});

test('a repository without an action has no section', () => {
  assert.equal(new Action(workspace.repository).section, '');
});
