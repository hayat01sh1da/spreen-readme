import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach } from 'node:test';
import { Repository } from '../src/repository.ts';

export const GEM = {
  'RubyGem/neat-tool.gemspec': `Gem::Specification.new do |spec|
  spec.name        = 'neat-tool'
  spec.version     = NeatTool::VERSION
  spec.summary     = 'Tidies things up.'
  spec.executables = ['neat']
end
`,
  'RubyGem/lib/neat_tool/version.rb': "module NeatTool\n  VERSION = '1.2.0'\nend\n",
  'RubyGem/Gemfile': "gem 'rubocop'\n",
  'RubyGem/Gemfile.lock': 'BUNDLED WITH\n  4.1.4\n',
  'RubyGem/Rakefile': 'Rake::TestTask.new\n',
  '.ruby-version': '4.1.0\n',
};

/** A throwaway git repository per test. */
export class Workspace {
  root = '';

  constructor() {
    beforeEach(() => {
      Reflect.deleteProperty(process.env, 'GITHUB_REPOSITORY');
      Reflect.deleteProperty(process.env, 'GITHUB_OUTPUT');
      this.root = mkdtempSync(join(tmpdir(), 'spreen-readme-'));
      this.git('init', '--quiet');
      this.git('remote', 'add', 'origin', 'git@github.com:me/neat-tool.git');
    });
    afterEach(() => { rmSync(this.root, { recursive: true, force: true }); });
  }

  /** Opened anew each time, because a repository lists its files once. */
  get repository(): Repository {
    return new Repository(this.root);
  }

  write(files: Record<string, string>): void {
    for (const [path, content] of Object.entries(files)) {
      mkdirSync(dirname(join(this.root, path)), { recursive: true });
      writeFileSync(join(this.root, path), content);
    }
  }

  read(path = 'README.md'): string {
    return readFileSync(join(this.root, path), 'utf8');
  }

  git(...args: string[]): void {
    execFileSync('git', ['-C', this.root, ...args]);
  }
}
