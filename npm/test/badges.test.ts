import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Badges } from '../src/badges.ts';
import { Workspace } from './helper.ts';

const workspace = new Workspace();

function badge(name: string): string {
  const url = 'https://github.com/me/neat-tool';
  return `[![Actions Status: ${name}](${url}/workflows/${name}/badge.svg)]` +
    `(${url}/actions?query=workflow%3A%22${name}%22)\n`;
}

function refresh(text: string): [string, string[]] {
  return new Badges(workspace.repository).refresh(text);
}

test('dead badges go and missing ones come', () => {
  workspace.write({ '.github/workflows/lint.yml': 'name: Lint\n', '.github/workflows/ci.yml': "name: 'CI'\n" });

  assert.deepEqual(refresh(`${badge('CodeQL')}${badge('Gone')}${badge('Lint')}\n# Mine\n`), [
    `${badge('CI')}${badge('CodeQL')}${badge('Lint')}\n# Mine\n`, ['Gone'],
  ]);
});

test('a README without badges stays without', () => {
  workspace.write({ '.github/workflows/ci.yml': 'name: CI\n' });

  assert.deepEqual(refresh('# Mine\n'), ['# Mine\n', []]);
});

test('badges that name the file are recognised', () => {
  const line = '[![CI](https://github.com/me/neat-tool/actions/workflows/ci.yml/badge.svg)](https://example.invalid)\n';
  workspace.write({ '.github/workflows/ci.yml': 'name: CI\n' });

  assert.deepEqual(refresh(line), [line, []]);
});

test('release workflows get no badge', () => {
  workspace.write({ '.github/workflows/a.yml': 'name: "CI"\n', '.github/workflows/b.yml': 'name: Release - Gem\n' });

  assert.deepEqual(new Badges(workspace.repository).lines, [badge('CI')]);
});
