import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Project } from '../src/project.ts';
import { GEM, Workspace } from './helper.ts';

const workspace = new Workspace();

test('every directory with a manifest is a project', () => {
  workspace.write({ ...GEM, 'package.json': '{}', 'RubyGem/requirements.txt': 'pytest\n' });
  const [root, gem] = Project.all(workspace.repository);

  assert.deepEqual([root?.isRoot, root?.languages], [true, 'Node.js']);
  assert.deepEqual(
    [gem?.directory, gem?.languages, gem?.description], ['RubyGem', 'Ruby and Python', 'Tidies things up.'],
  );
  assert.deepEqual(gem?.packages.map((ecosystem) => ecosystem.package), ['neat-tool']);
});
