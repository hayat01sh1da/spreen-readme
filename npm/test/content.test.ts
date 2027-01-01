import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Content } from '../src/content.ts';
import { Project } from '../src/project.ts';
import { GEM, Workspace } from './helper.ts';

const workspace = new Workspace();

test('the packages give the values', () => {
  workspace.write(GEM);
  const values = new Content({ repository: workspace.repository, projects: Project.all(workspace.repository) }).root;

  assert.deepEqual([values.get('name'), values.get('description')], ['neat-tool', 'Tidies things up.']);
  assert.equal(values.get('packages'), '|Package |Command |\n|:-|:-|\n|RubyGems gem `neat-tool` |`neat` |\n');
  assert.equal(values.get('commands'), '### 0-1. `neat`\n\n_TODO: describe what `neat` does._\n');
});

test('parts that do not apply are empty', () => {
  const values = new Content({ repository: workspace.repository, projects: [] }).root;

  assert.equal(values.get('description'), '_TODO: describe what this repository does._');
  assert.deepEqual(['packages', 'commands', 'action'].map((name) => values.get(name)), ['', '', '']);
});

test('a directory has the commands of its language', () => {
  workspace.write(GEM);
  const { repository } = workspace;
  const [project] = Project.all(repository);
  assert.ok(project);
  const values = new Content({ repository, projects: [project] }).directory(project);

  assert.equal(values.get('environment'), '- Ruby 4.1.0\n- Bundler 4.1.4\n');
  assert.equal(values.get('test'), '```command\n$ bundle exec rake\n```\n');
});
