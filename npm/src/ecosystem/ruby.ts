import { basename } from 'node:path/posix';
import { escapeRegExp } from '../text.ts';
import { Ecosystem, versionLine } from './base.ts';
import type { Artifact } from './base.ts';

const UNKNOWN_VERSION = 'X.Y.Z';

/** Gems and other Ruby projects. */
export class Ruby extends Ecosystem {
  static readonly MANIFEST = /^(?:Gemfile|[^.].*\.gemspec)$/;

  override readonly language = 'Ruby';
  override readonly kind = 'RubyGems gem';

  override get environment(): string[] {
    const ruby = this.pinned('.ruby-version') || this.#field('required_ruby_version');
    const bundler = /^BUNDLED WITH\n\s+(\S+)/m.exec(this.read('Gemfile.lock'))?.[1];
    return [versionLine({ name: 'Ruby', version: ruby }), ...(bundler ? [`- Bundler ${bundler}`] : [])];
  }

  override get package(): string {
    return this.#field('name');
  }

  override get description(): string {
    return this.#field('summary');
  }

  override get commands(): string[] {
    const listed = /\.executables\s*=\s*(?:%w)?\[([^\]]*)\]/.exec(this.#gemspec)?.[1];
    if (listed !== undefined) return listed.match(/[\w.-]+/g) ?? [];

    return this.package ? this.files(/^exe\/[^/]+$/).map((file) => basename(file)) : [];
  }

  override get install(): string[] {
    return this.package ? [`gem install ${this.package}`] : [];
  }

  override get setup(): string[] {
    const checksums = /^CHECKSUMS$/m.test(this.read('Gemfile.lock'));
    return ['bundle install', ...(checksums ? ['bundle lock --add-checksums'] : [])];
  }

  override get run(): string[] {
    return this.#isRails ? ['bin/rails server'] : super.run;
  }

  override get test(): string[] {
    if (this.#hasGem('rspec') || this.#hasGem('rspec-rails')) return ['bundle exec rspec'];
    if (this.#isRails) return ['bin/rails test'];

    return /TestTask|:test\b/.test(this.read('Rakefile')) ? ['bundle exec rake'] : [];
  }

  override get lint(): string[] {
    return this.#hasGem('rubocop') ? ['bundle exec rubocop'] : [];
  }

  override get types(): string[] {
    if (!this.has('Steepfile')) return [];

    const generated = this.files(/^sig\/generated\//).length > 0;
    return [...(generated ? ['bundle exec rbs-inline --output sig/generated/ .'] : []), 'bundle exec steep check'];
  }

  override get build(): string[] {
    if (!this.package) return [];

    return [`gem build ${this.#gemspecPath}`, `gem install ./${this.package}-${this.#version}.gem`];
  }

  override get artifacts(): Artifact[] {
    if (!this.package || this.#version === UNKNOWN_VERSION) return [];

    const pattern = new RegExp(`(?<![\\w-])${escapeRegExp(this.package)}-\\d+(?:\\.\\w+)+\\.gem\\b`, 'g');
    return [[pattern, `${this.package}-${this.#version}.gem`]];
  }

  get #gemspecPath(): string {
    return this.files(/^[^/]+\.gemspec$/)[0] ?? '';
  }

  get #gemspec(): string {
    return this.#gemspecPath && this.read(this.#gemspecPath);
  }

  #field(name: string): string {
    return new RegExp(`\\.${name}\\s*=\\s*(['"])(.*?)\\1`).exec(this.#gemspec)?.[2] ?? '';
  }

  get #version(): string {
    const written = this.files(/^lib\/.*version\.rb$/)
      .map((file) => /VERSION\s*=\s*['"]([^'"]+)/.exec(this.read(file))?.[1]);
    return [this.#field('version'), ...written].find(Boolean) ?? UNKNOWN_VERSION;
  }

  get #isRails(): boolean {
    return this.has('bin/rails');
  }

  #hasGem(name: string): boolean {
    const declaration = new RegExp(`^\\s*(?:gem|\\w+\\.add_\\w*dependency)[\\s(]+['"]${escapeRegExp(name)}['"]`, 'm');
    return declaration.test(`${this.read('Gemfile')}\n${this.#gemspec}`);
  }
}
