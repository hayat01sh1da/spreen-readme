import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Ruby } from '../src/ecosystem/ruby.ts';
import { GEM, Workspace } from './helper.ts';

const workspace = new Workspace();

test('the gemspec describes the package', () => {
  workspace.write(GEM);
  const ruby = new Ruby({ repository: workspace.repository, directory: 'RubyGem' });

  assert.deepEqual([ruby.package, ruby.description, ruby.commands], ['neat-tool', 'Tidies things up.', ['neat']]);
  assert.deepEqual(ruby.environment, ['- Ruby 4.1.0', '- Bundler 4.1.4']);
  assert.deepEqual([ruby.test, ruby.lint], [['bundle exec rake'], ['bundle exec rubocop']]);
});

test('the file name of the gem follows the version', () => {
  workspace.write(GEM);
  const [[pattern, name] = [/$/, '']] = new Ruby({ repository: workspace.repository, directory: 'RubyGem' }).artifacts;

  assert.equal('a neat-tool-0.9.0.gem'.replace(pattern, name), 'a neat-tool-1.2.0.gem');
});

test('a directory without a gemspec is no package', () => {
  workspace.write({ Gemfile: "gem 'rspec'\n" });
  const ruby = new Ruby({ repository: workspace.repository, directory: '.' });

  assert.deepEqual([ruby.package, ruby.test, ruby.install], ['', ['bundle exec rspec'], []]);
});

test('Ruby on Rails brings its own commands', () => {
  workspace.write({ 'Gemfile': "gem 'rails'\n", 'bin/rails': '' });
  const { run, test: tests } = new Ruby({ repository: workspace.repository, directory: '.' });

  assert.deepEqual([run, tests], [['bin/rails server'], ['bin/rails test']]);
});

test('Ruby on Rails with RSpec', () => {
  workspace.write({ 'Gemfile': "gem 'rails'\ngem 'rspec-rails'\n", 'bin/rails': '' });
  const { run, test: tests } = new Ruby({ repository: workspace.repository, directory: '.' });

  assert.deepEqual([run, tests], [['bin/rails server'], ['bundle exec rspec']]);
});
