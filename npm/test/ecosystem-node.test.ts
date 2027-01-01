import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Node } from '../src/ecosystem/node.ts';
import { Workspace } from './helper.ts';

const workspace = new Workspace();

test('the scripts become commands', () => {
  workspace.write({
    'package.json': '{"name":"app","scripts":{"dev":"vite","test":"vitest"}}', 'pnpm-lock.yaml': '',
    '.node-version': '26.1.0\n',
  });
  const node = new Node({ repository: workspace.repository, directory: '.' });

  assert.deepEqual([node.environment, node.run], [['- Node.js 26.1.0'], ['pnpm run dev']]);
  assert.equal(node.package, '');
});

test('a project with a command is a package', () => {
  workspace.write({ 'package.json': '{"name":"@me/neat","bin":"cli.js","packageManager":"pnpm@12.1.0+sha512.a"}' });
  const node = new Node({ repository: workspace.repository, directory: '.' });

  assert.deepEqual([node.package, node.commands], ['@me/neat', ['neat']]);
  assert.equal(node.environment.at(-1), '- pnpm 12.1.0');
});

test('a broken manifest says nothing', () => {
  workspace.write({ 'package.json': '{' });
  const node = new Node({ repository: workspace.repository, directory: '.' });

  assert.deepEqual([node.package, node.description, node.test], ['', '', []]);
});
