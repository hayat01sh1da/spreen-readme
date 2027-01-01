import { Ecosystem, versionLine } from './base.ts';

type Mapping = Record<string, unknown>;

/** npm packages and other Node.js projects, front-end frameworks included. */
export class Node extends Ecosystem {
  static readonly MANIFEST = /^package\.json$/;

  override readonly language = 'Node.js';
  override readonly kind = 'npm package';
  #manifest: Mapping | undefined;

  override get environment(): string[] {
    const node = this.pinned('.node-version', '.nvmrc') || this.#text(this.#mapping('engines').node);
    const [, manager, version] = /^(\w+)@(\d[\w.]*)/.exec(this.#text(this.#fields.packageManager)) ?? [];
    return [
      versionLine({ name: 'Node.js', version: node }),
      ...(manager && version ? [`- ${manager} ${version}`] : []),
    ];
  }

  override get package(): string {
    const shipped = ['bin', 'exports', 'files', 'publishConfig'].some((key) => Object.hasOwn(this.#fields, key));
    return shipped && !this.#fields.private ? this.#text(this.#fields.name) : '';
  }

  override get description(): string {
    return this.#text(this.#fields.description);
  }

  override get commands(): string[] {
    if (!this.package) return [];
    if (typeof this.#fields.bin === 'string') return [this.package.split('/').at(-1) ?? ''];

    return Object.keys(this.#mapping('bin'));
  }

  override get install(): string[] {
    return this.package ? [`npm install ${this.package}`] : [];
  }

  override get setup(): string[] {
    return [`${this.#manager} install`];
  }

  override get run(): string[] {
    const started = this.#script('dev', 'start', 'serve');
    return started.length > 0 ? started : super.run;
  }

  override get test(): string[] {
    return this.#script('test');
  }

  override get lint(): string[] {
    return this.#script('lint');
  }

  override get types(): string[] {
    return this.#script('typecheck', 'type-check', 'check-types');
  }

  override get build(): string[] {
    return this.#script('build');
  }

  get #fields(): Mapping {
    return (this.#manifest ??= parse(this.read('package.json')));
  }

  #mapping(name: string): Mapping {
    const value = this.#fields[name];
    return isMapping(value) ? value : {};
  }

  #text(value: unknown): string {
    return typeof value === 'string' ? value : '';
  }

  get #manager(): string {
    if (this.has('pnpm-lock.yaml')) return 'pnpm';

    return this.has('yarn.lock') ? 'yarn' : 'npm';
  }

  #script(...names: string[]): string[] {
    const name = names.find((candidate) => Object.hasOwn(this.#mapping('scripts'), candidate));
    return name ? [`${this.#manager} run ${name}`] : [];
  }
}

function parse(text: string): Mapping {
  try {
    const parsed: unknown = JSON.parse(text);
    return isMapping(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function isMapping(value: unknown): value is Mapping {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
