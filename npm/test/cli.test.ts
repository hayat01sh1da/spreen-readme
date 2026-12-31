import assert from 'node:assert/strict';
import { mkdtempSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { VERSION } from '../src/index.ts';
import { CommandWorkspace } from './command.ts';

const workspace = new CommandWorkspace();

test('the version', () => {
  assert.deepEqual(workspace.update('--version'), { status: 0, out: `${VERSION}\n`, err: '' });
});

test('the help', () => {
  assert.match(workspace.update('--help').out, /^Usage: readme-update \[options\]\n/);
});

test('unknown options and arguments are refused', () => {
  assert.deepEqual(workspace.update('--nope'), { status: 1, out: '', err: 'invalid option: --nope\n' });
  assert.deepEqual(workspace.update('a', 'b'), { status: 1, out: '', err: 'Unexpected arguments: a b\n' });
});

test('outside of a repository', () => {
  const directory = mkdtempSync(join(tmpdir(), 'spreen-readme-'));
  const { status, err } = workspace.update('--path', directory);
  rmdirSync(directory);

  assert.equal(status, 1);
  assert.match(err, /not a git repository/);
});

test('the step outputs are written', () => {
  process.env.GITHUB_OUTPUT = join(workspace.root, '.git', 'output');
  workspace.update();

  assert.equal(workspace.read('.git/output'), 'changed=true\nplaceholders=3\n');
});
