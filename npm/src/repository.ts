import { spawnSync } from 'node:child_process';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { basename as nameOf, dirname } from 'node:path/posix';
import { SpreenReadmeError } from './error.ts';
import { byBytes } from './text.ts';

const SKIPPED = new Set(['node_modules', 'vendor', 'test', 'tests', 'spec', 'fixtures', 'examples', 'docs']);

/** The repository the READMEs describe. */
export class Repository {
  readonly root: string;
  #files: string[] | undefined;
  #slug: string | undefined;

  constructor(path = '.') {
    this.root = path;
    this.root = resolve(this.#git('rev-parse', '--show-toplevel').trim());
  }

  /** Tracked files plus the ones not committed yet; .gitignore is honoured. */
  get files(): string[] {
    return (this.#files ??= [...new Set(
      this.#git('ls-files', '-z', '--cached', '--others', '--exclude-standard').split('\0').filter(Boolean),
    )].filter((path) => statSync(join(this.root, path), { throwIfNoEntry: false })?.isFile()).sort(byBytes));
  }

  has(path: string): boolean {
    return this.files.includes(path);
  }

  /** The text of a file with `\n` line endings, empty when it is missing. */
  read(path: string): string {
    return this.has(path) ? this.raw(path).replaceAll('\r\n', '\n') : '';
  }

  raw(path: string): string {
    return readFileSync(join(this.root, path), 'utf8');
  }

  write({ path, content }: { path: string; content: string }): void {
    writeFileSync(join(this.root, path), content);
  }

  /** `owner/name` on GitHub, empty when the remote is somewhere else. */
  get slug(): string {
    return (this.#slug ??= [
      process.env.GITHUB_REPOSITORY,
      /github[^/:]*[:/]([^/:]+\/[^/]+?)(?:\.git)?\/?$/.exec(this.#try('remote', 'get-url', 'origin'))?.[1],
    ].find(Boolean) ?? '');
  }

  get name(): string {
    return basename(this.slug || this.root);
  }

  /** The newest release tag, empty when there is none. */
  get tag(): string {
    return this.#try('describe', '--tags', '--abbrev=0');
  }

  /** The directories that hold a file with one of these names, `.` for the root. */
  directoriesWith(pattern: RegExp): string[] {
    const found = new Set(this.files.filter((path) => pattern.test(nameOf(path))).map((path) => dirname(path)));
    return [...found].filter((path) => (
      path === '.' || !path.split('/').some((part) => part.startsWith('.') || SKIPPED.has(part))
    ));
  }

  #git(...args: string[]): string {
    const { error, status, stdout, stderr } = spawnSync('git', ['-C', this.root, ...args], {
      encoding: 'utf8', maxBuffer: Infinity,
    });
    if (error) throw new SpreenReadmeError('git is not installed');
    if (status !== 0) throw new SpreenReadmeError(stderr.trim());

    return stdout;
  }

  /** Empty when the command fails. */
  #try(...args: string[]): string {
    try {
      return this.#git(...args).trim();
    } catch (error) {
      if (error instanceof SpreenReadmeError) return '';
      throw error;
    }
  }
}
