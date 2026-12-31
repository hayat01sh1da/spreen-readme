import { basename } from 'node:path/posix';
import type { Repository } from './repository.ts';
import { byBytes, escapeRegExp, linesOf } from './text.ts';

/** Workflows GitHub runs without a file in the repository. */
const DYNAMIC = new Set(['CodeQL', 'Dependabot Updates', 'Dependency Graph', 'pages-build-deployment']);

/** The status badges of the workflows. */
export class Badges {
  readonly #slug: string;
  /** Workflow names by file name. */
  readonly #workflows: Map<string, string>;

  constructor(repository: Repository) {
    this.#slug = repository.slug;
    this.#workflows = new Map(repository.files.filter((path) => /^\.github\/workflows\/[^/]+\.ya?ml$/.test(path))
      .map((path): [string, string] => {
        const name = /^name:(.*)$/m.exec(repository.read(path))?.[1]?.trim() ?? '';
        return [basename(path), /^(["'])(.*)\1$/.exec(name)?.[2] ?? name];
      }).filter(([, name]) => name));
  }

  /** Release workflows run on tags only, so they get no badge of their own. */
  get lines(): string[] {
    if (!this.#slug) return [];

    return sort([...this.#workflows.values()].filter((name) => !/^Release\b/.test(name))
      .map((name) => this.#badge(name)));
  }

  /**
   * Drops the badges of workflows that are gone and adds the missing ones to a
   * README that has badges. Returns the names of the ones it dropped as well.
   */
  refresh(text: string): [text: string, dropped: string[]] {
    const present = linesOf(text).filter((line) => this.#workflowOf(line) !== undefined);
    const known = present.map((line) => this.#workflowOf(line) ?? '');
    const dead = present.filter((line) => !this.#isAlive(this.#workflowOf(line) ?? ''));
    const missing = this.lines.filter((line) => !known.includes(this.#workflowOf(line) ?? ''));
    if (present.length === 0 || (dead.length === 0 && missing.length === 0)) return [text, []];

    const badges = sort([...present.filter((line) => !dead.includes(line)), ...missing]);
    return [replace(text, present, badges), dead.map((line) => this.#workflowOf(line) ?? '')];
  }

  #badge(name: string): string {
    const url = `https://github.com/${this.#slug}`;
    const encoded = encodeURIComponent(name).replace(/[!'()*]/g, (char) => (
      `%${char.charCodeAt(0).toString(16).toUpperCase()}`
    ));
    return `[![Actions Status: ${name}](${url}/workflows/${encoded}/badge.svg)]` +
      `(${url}/actions?query=workflow%3A%22${encoded}%22)\n`;
  }

  /** The name of the workflow a line shows, undefined when it is no badge of this repository. */
  #workflowOf(line: string): string | undefined {
    if (!this.#slug || !line.startsWith('[![')) return undefined;

    const badge = new RegExp(`${escapeRegExp(this.#slug)}/(?:actions/)?workflows/([^/)]+)/badge\\.svg`, 'i');
    const id = badge.exec(line)?.[1];
    if (id === undefined) return undefined;

    const name = decode(id);
    return this.#workflows.get(name) ?? name;
  }

  #isAlive(name: string): boolean {
    return DYNAMIC.has(name) || [...this.#workflows.values()].includes(name);
  }
}

function decode(id: string): string {
  try {
    return decodeURIComponent(id);
  } catch {
    return id;
  }
}

function sort(badges: readonly string[]): string[] {
  const label = (line: string): string => (
    /^\[!\[(?:Actions Status: )?([^\]]*)/.exec(line)?.[1]?.toLowerCase() ?? ''
  );
  return [...badges].sort((one, other) => byBytes(label(one), label(other)));
}

/** Puts the new badges where the first one was. */
function replace(text: string, old: readonly string[], badges: readonly string[]): string {
  let placed = false;
  return linesOf(text).map((line) => {
    if (!old.includes(line)) return line;
    if (placed) return '';

    placed = true;
    return badges.join('');
  }).join('');
}
