import { escapeRegExp } from '../text.ts';
import { Ecosystem, versionLine } from './base.ts';
import type { Artifact } from './base.ts';

const UNKNOWN_VERSION = 'X.Y.Z';

/** Python libraries and other Python projects. */
export class Python extends Ecosystem {
  static readonly MANIFEST = /^(?:pyproject\.toml|requirements\.txt|setup\.py)$/;

  override readonly language = 'Python';
  override readonly kind = 'PyPI library';

  override get environment(): string[] {
    return [versionLine({ name: 'Python', version: this.pinned('.python-version') || this.#field('requires-python') })];
  }

  override get package(): string {
    return this.#field('name');
  }

  override get description(): string {
    return this.#field('description');
  }

  override get commands(): string[] {
    return [...this.#table('project.scripts').matchAll(/^["']?([\w.-]+)["']?\s*=/gm)].map(([, name = '']) => name);
  }

  override get install(): string[] {
    return this.package ? [`${this.#installer} install ${this.package}`] : [];
  }

  override get setup(): string[] {
    return [`pip install ${this.has('requirements.txt') ? '-r requirements.txt' : '-e .'}`];
  }

  override get run(): string[] {
    return this.has('manage.py') ? ['python manage.py runserver'] : super.run;
  }

  override get test(): string[] {
    if (this.#hasLibrary('pytest') || /^\[tool\.pytest/m.test(this.#project)) return ['pytest'];

    return this.has('manage.py') ? ['python manage.py test'] : [];
  }

  override get lint(): string[] {
    return [...(this.#hasLibrary('flake8') ? ['flake8 .'] : []), ...(this.#hasLibrary('ruff') ? ['ruff check .'] : [])];
  }

  override get types(): string[] {
    return [...(this.#hasLibrary('mypy') ? ['mypy .'] : []), ...(this.#hasLibrary('pyright') ? ['pyright'] : [])];
  }

  override get build(): string[] {
    if (!this.package) return [];

    return [
      'python -m build', `${this.#installer} install ./dist/${this.#wheel}-${this.#version}-py3-none-any.whl`,
    ];
  }

  override get artifacts(): Artifact[] {
    if (!this.package || this.#version === UNKNOWN_VERSION) return [];

    const pattern = `(?<![\\w-])${escapeRegExp(this.#wheel)}-\\d+(?:\\.\\w+)+-py3-none-any\\.whl\\b`;
    return [[new RegExp(pattern, 'g'), `${this.#wheel}-${this.#version}-py3-none-any.whl`]];
  }

  get #project(): string {
    return this.read('pyproject.toml');
  }

  get #installer(): string {
    return this.commands.length > 0 ? 'pipx' : 'pip';
  }

  get #wheel(): string {
    return this.package.replace(/[-_.]+/g, '_').toLowerCase();
  }

  get #version(): string {
    return this.#field('version') || UNKNOWN_VERSION;
  }

  /** The lines of one TOML table. */
  #table(name: string): string {
    const table = new RegExp(`^\\[${escapeRegExp(name)}\\][^\\n]*\\n([^]*?)(?=^\\[|(?![^]))`, 'm');
    return table.exec(this.#project)?.[1] ?? '';
  }

  #field(name: string): string {
    return new RegExp(`^${name}\\s*=\\s*(["'])(.*?)\\1`, 'm').exec(this.#table('project'))?.[2] ?? '';
  }

  #hasLibrary(name: string): boolean {
    const library = `(?<![\\w-])${escapeRegExp(name)}(?![\\w-])`;
    return new RegExp(`^${library}`, 'm').test(this.read('requirements.txt')) ||
      new RegExp(`^\\s*(?:[\\w-]+\\s*=\\s*\\[.*)?["']${library}`, 'm').test(this.#project);
  }
}
