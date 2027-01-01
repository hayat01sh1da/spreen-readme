import { readFileSync, statSync } from 'node:fs';
import { Badges } from './badges.ts';
import { Content } from './content.ts';
import type { Values } from './content.ts';
import type { Ecosystem } from './ecosystem/base.ts';
import { SpreenReadmeError } from './error.ts';
import { Merger } from './merger.ts';
import { placeholdersIn } from './placeholder.ts';
import { Project } from './project.ts';
import { Repository } from './repository.ts';
import { DIRECTORY, render, ROOT, ROOT_PROJECT } from './template.ts';

const README = /^readme(?:\.\w+)?$/i;

export interface ApplicationOptions {
  /** Repository to update. */
  path?: string;
  /** Template of the README at the root, relative to the current directory. */
  template?: string;
  /** Template of the READMEs of the language directories. */
  directoryTemplate?: string;
  /** Leaves the READMEs of the language directories alone. */
  rootOnly?: boolean;
  /** Finds out what would change without changing it. */
  check?: boolean;
}

/**
 * Creates and updates the README at the root of a repository and the ones
 * of its language and framework directories.
 */
export class Application {
  readonly created: string[] = [];
  readonly updated: string[] = [];
  readonly notices: string[] = [];
  /** How many placeholders each README still has. */
  readonly placeholders = new Map<string, number>();
  readonly #repository: Repository;
  readonly #projects: readonly Project[];
  readonly #template: string | undefined;
  readonly #directoryTemplate: string | undefined;
  readonly #rootOnly: boolean;
  readonly #check: boolean;

  static run(options: ApplicationOptions = {}): Application {
    const application = new Application(options);
    application.run();
    return application;
  }

  constructor({ path = '.', template, directoryTemplate, rootOnly = false, check = false }: ApplicationOptions = {}) {
    this.#repository = new Repository(path);
    this.#projects = Project.all(this.#repository);
    this.#template = load(template);
    this.#directoryTemplate = load(directoryTemplate);
    this.#rootOnly = rootOnly;
    this.#check = check;
  }

  run(): void {
    const content = new Content({ repository: this.#repository, projects: this.#projects });
    const own = this.#projects.some(({ isRoot }) => isRoot);
    const all = this.#projects.flatMap(({ ecosystems }) => ecosystems);
    this.#process('.', this.#template, own ? ROOT_PROJECT : ROOT, content.root, all);
    if (this.#rootOnly) return;

    for (const project of this.#projects) {
      if (project.isRoot || this.#isCovered(project.directory)) continue;

      const { directory, ecosystems } = project;
      this.#process(directory, this.#directoryTemplate, DIRECTORY, content.directory(project), ecosystems);
    }
  }

  get isChanged(): boolean {
    return this.created.length > 0 || this.updated.length > 0;
  }

  /**
   * A directory without a README is left alone when the README of a directory
   * above it, other than the root, already speaks for it.
   */
  #isCovered(directory: string): boolean {
    if (this.#repository.has(this.#readmeIn(directory))) return false;

    const parts = directory.split('/');
    return parts.slice(1).some((_, index) => (
      this.#repository.has(this.#readmeIn(parts.slice(0, index + 1).join('/')))
    ));
  }

  #process(
    directory: string, template: string | undefined, fallback: string, values: Values, ecosystems: readonly Ecosystem[],
  ): void {
    const path = this.#readmeIn(directory);
    if (!path.toLowerCase().endsWith('.md')) {
      this.notices.push(`${path} is not Markdown and stays as it is`);
      return;
    }
    const rendered = render({ template: template ?? fallback, values });
    const current = this.#repository.read(path);
    const result = new Merger({ rendered, values, ecosystems, add: template !== undefined }).merge(current);
    this.#save(path, current, this.#refreshBadges(path, result));
  }

  #readmeIn(directory: string): string {
    const prefix = directory === '.' ? '' : `${directory}/`;
    const found = this.#repository.files.filter((file) => (
      file.startsWith(prefix) && README.test(file.slice(prefix.length))
    ));
    return found.find((file) => file.toLowerCase().endsWith('.md')) ?? found[0] ?? `${prefix}README.md`;
  }

  #refreshBadges(path: string, text: string): string {
    const [result, dropped] = new Badges(this.#repository).refresh(text);
    for (const name of dropped) {
      this.notices.push(`${path}: removed the badge of \`${name}\`, which no longer exists`);
    }
    return result;
  }

  /** Files that use Windows line endings keep them. */
  #save(path: string, current: string, result: string): void {
    const count = placeholdersIn(result).length;
    if (count > 0) this.placeholders.set(path, count);
    if (result === current) return;

    const exists = this.#repository.has(path);
    const isWindows = exists && /^[^\n]*\r\n/.test(this.#repository.raw(path));
    (exists ? this.updated : this.created).push(path);
    if (!this.#check) this.#repository.write({ path, content: isWindows ? result.replaceAll('\n', '\r\n') : result });
  }
}

function load(path: string | undefined): string | undefined {
  if (path === undefined) return undefined;
  if (!statSync(path, { throwIfNoEntry: false })?.isFile()) {
    throw new SpreenReadmeError(`Template \`${path}\` does not exist`);
  }
  return readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
}
