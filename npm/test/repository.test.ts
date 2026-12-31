import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Workspace } from './helper.ts';

const workspace = new Workspace();

test('the remote names the repository', () => {
  const { slug, name, tag } = workspace.repository;

  assert.deepEqual([slug, name, tag], ['me/neat-tool', 'neat-tool', '']);
});

test('ignored files are left out', () => {
  workspace.write({ '.gitignore': '*.log\n', 'a.log': '', 'b.txt': '1\r\n2\r\n' });
  const { repository } = workspace;

  assert.deepEqual(repository.files, ['.gitignore', 'b.txt']);
  assert.equal(repository.read('b.txt'), '1\n2\n');
  assert.equal(repository.read('a.log'), '');
});

test('directories of dependencies and tests are skipped', () => {
  workspace.write({ 'Gemfile': '', 'one/Gemfile': '', 'vendor/two/Gemfile': '', '.three/Gemfile': '' });

  assert.deepEqual(workspace.repository.directoriesWith(/^Gemfile$/).sort(), ['.', 'one']);
});
