import { placeholderFor } from '../placeholder.ts';
import type { Repository } from '../repository.ts';

/** A file name that contains the version, as a pattern and what it becomes. */
export type Artifact = readonly [pattern: RegExp, name: string];

/**
 * What one language says about a directory. Everything is read from the
 * files; nothing of the project is executed.
 */
export abstract class Ecosystem {
  readonly #repository: Repository;
  readonly #directory: string;

  constructor({ repository, directory }: { repository: Repository; directory: string }) {
    this.#repository = repository;
    this.#directory = directory;
  }

  abstract readonly language: string;
  /** The kind of the package, such as `npm package`. */
  abstract readonly kind: string;

  /** `- Node.js 26.1.0` lines. */
  abstract get environment(): string[];
  /** The name of the package, empty when the directory holds none. */
  abstract get package(): string;
  abstract get description(): string;
  /** The commands the package installs. */
  abstract get commands(): string[];
  /** How a user installs the package. */
  abstract get install(): string[];
  /** How a developer installs the dependencies. */
  abstract get setup(): string[];
  abstract get test(): string[];
  abstract get lint(): string[];
  abstract get types(): string[];
  abstract get build(): string[];

  get run(): string[] {
    return this.commands.map((command) => `${command} --help`);
  }

  get artifacts(): Artifact[] {
    return [];
  }

  protected has(name: string): boolean {
    return this.#repository.has(this.#path(name));
  }

  protected read(name: string): string {
    return this.#repository.read(this.#path(name));
  }

  /** The files directly in the directory or below it. */
  protected files(pattern: RegExp): string[] {
    const prefix = this.#path('');
    return this.#repository.files.filter((file) => file.startsWith(prefix)).map((file) => file.slice(prefix.length))
      .filter((name) => pattern.test(name));
  }

  /** The first line of a version file here or at the root. */
  protected pinned(...names: string[]): string {
    return names.flatMap((name) => [this.read(name), this.#repository.read(name)])
      .map((text) => /^\s*v?(\d[\w.-]*)/.exec(text)?.[1]).find(Boolean) ?? '';
  }

  #path(name: string): string {
    return this.#directory === '.' ? name : `${this.#directory}/${name}`;
  }
}

/** `- Node.js 26.1.0`, or a placeholder. */
export function versionLine({ name, version }: { name: string; version: string }): string {
  return `- ${version ? `${name} ${version}` : placeholderFor(`state the ${name} version.`)}`;
}
