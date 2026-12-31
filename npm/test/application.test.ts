import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { Application } from '../src/index.ts';
import { CommandWorkspace } from './command.ts';
import { GEM } from './helper.ts';

const BADGE = '[![Actions Status: CI - Gem](https://github.com/me/neat-tool/workflows/CI%20-%20Gem/badge.svg)]' +
  '(https://github.com/me/neat-tool/actions?query=workflow%3A%22CI%20-%20Gem%22)';

const CREATED = `${BADGE}

# neat-tool

Tidies things up.

|Package |Command |
|:-|:-|
|RubyGems gem \`neat-tool\` |\`neat\` |

## 1. Quickstart

\`\`\`command
$ gem install neat-tool
\`\`\`

\`\`\`command
$ neat --help
\`\`\`

## 2. What Each Command Does

### 2-1. \`neat\`

_TODO: describe what \`neat\` does._

## 3. Development

- _TODO: state the common environment, such as the operating system._
- [RubyGem](./RubyGem/README.md) — Ruby sources under [./RubyGem/](./RubyGem/)
- Release notes live in [CHANGELOG.md](./CHANGELOG.md)
`;

const workspace = new CommandWorkspace();

function exists(path: string): boolean {
  return existsSync(join(workspace.root, path));
}

test('missing READMEs are created', () => {
  workspace.write({
    ...GEM, 'CHANGELOG.md': '', '.github/workflows/ci.yml': 'name: CI - Gem\n',
    '.github/workflows/release.yml': 'name: Release - Gem\n',
  });
  const application = Application.run({ path: workspace.root });

  assert.deepEqual(application.created, ['README.md', 'RubyGem/README.md']);
  assert.deepEqual([...application.placeholders], [['README.md', 2]]);
  assert.equal(workspace.read(), CREATED);
});

test('directory READMEs only have the sections that apply', () => {
  workspace.write(GEM);
  workspace.update();
  const readme = workspace.read('RubyGem/README.md');

  assert.deepEqual(readme.match(/^## .*/gm), [
    '## 1. Environment', '## 2. Installation', '## 3. Execution', '## 4. Unit Test', '## 5. Static Code Analysis',
    '## 6. Build',
  ]);
  assert.ok(readme.includes('- Ruby 4.1.0\n- Bundler 4.1.4\n'));
  assert.ok(readme.includes('$ gem install ./neat-tool-1.2.0.gem'));
});

test('an empty repository gets placeholders', () => {
  assert.ok(workspace.update().out.includes('To fill in: README.md (3 TODO)'));
  assert.ok(workspace.read().startsWith(
    '# neat-tool\n\n_TODO: describe what this repository does._\n\n## 1. Quickstart\n',
  ));
});

test('a second run changes nothing', () => {
  workspace.write(GEM);
  workspace.update();

  assert.match(workspace.update().out, /^Every README is up to date\.\n/);
});

test('only facts change in an existing README', () => {
  const readme = '## 1. Environment\n\n- Ruby 3.4.1\n- Docker 29\n\n## 2. My Build\n\nMine.\n' +
    '$ gem install ./neat-tool-0.9.0.gem\n';
  workspace.write({ ...GEM, 'RubyGem/README.md': readme });
  workspace.update();

  assert.equal(workspace.read('RubyGem/README.md'), readme.replace('3.4.1', '4.1.0').replace('0.9.0', '1.2.0'));
});

test('a placeholder is filled once the answer is known', () => {
  workspace.update();
  workspace.write(GEM);
  workspace.update();

  assert.ok(workspace.read().includes('# neat-tool\n\nTidies things up.\n'));
  assert.ok(workspace.read().includes('## 1. Quickstart\n\n```command\n$ gem install neat-tool\n'));
});

test('Windows line endings are kept', () => {
  workspace.write({ ...GEM, 'README.md': '# neat\r\n\r\n$ ./neat-tool-0.9.0.gem\r\n' });
  workspace.update();

  assert.equal(workspace.read(), '# neat\r\n\r\n$ ./neat-tool-1.2.0.gem\r\n');
});

test('a directory below a documented one is left alone', () => {
  workspace.write({ 'python/README.md': 'Exercises\n', 'python/one/requirements.txt': 'pytest\n' });
  workspace.update();

  assert.ok(!exists('python/one/README.md'));
});

test('a check changes nothing', () => {
  workspace.write(GEM);
  const { status, out } = workspace.update('--check');

  assert.equal(status, 1);
  assert.ok(out.includes('Missing: README.md'));
  assert.ok(!exists('README.md'));
});

test('the root only', () => {
  workspace.write(GEM);
  workspace.update('--root-only');

  assert.ok(!exists('RubyGem/README.md'));
});

test('a project at the root has one README', () => {
  workspace.write({
    'package.json': '{"name":"app","scripts":{"dev":"vite","test":"vitest"}}', 'pnpm-lock.yaml': '',
    '.node-version': '26.1.0\n',
  });
  workspace.update();

  assert.ok(workspace.read().includes('## 1. Environment\n\n- Node.js 26.1.0\n'));
  assert.ok(workspace.read().includes('$ pnpm run dev'));
  assert.ok(!workspace.read().includes('npm install app'));
});

test('a removed badge is reported', () => {
  const badge = '[![Actions Status: Gone](https://github.com/me/neat-tool/workflows/Gone/badge.svg)]';
  workspace.write({ 'README.md': `${badge}(https://example.invalid)\n` });

  assert.ok(workspace.update().out.includes('Note: README.md: removed the badge of `Gone`, which no longer exists'));
});

test('a README in another format is left alone', () => {
  workspace.write({ 'README.rst': 'Mine\n' });

  assert.ok(workspace.update().out.includes('Note: README.rst is not Markdown and stays as it is'));
  assert.ok(!exists('README.md'));
});
