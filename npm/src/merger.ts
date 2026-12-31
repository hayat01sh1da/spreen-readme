import type { Values } from './content.ts';
import { Document, keyOf } from './document.ts';
import type { Section } from './document.ts';
import type { Ecosystem } from './ecosystem/base.ts';
import { isPlaceholder, placeholderFor, placeholdersIn } from './placeholder.ts';

const VERSION_LINE = /^(- (Ruby|Bundler|Python|Node)(?:\.js)? v?)(\d[\w.-]*)$/gm;

export interface MergerOptions {
  rendered: Document;
  values: Values;
  ecosystems: readonly Ecosystem[];
  /** Whether missing sections are added. */
  add: boolean;
}

/**
 * Brings an existing README up to date. What people wrote stays: only
 * placeholders, pinned versions and artifact names are replaced. Sections are
 * added when a template asks for them, because that renumbers the headings
 * other files may link to.
 */
export class Merger {
  readonly #rendered: Document;
  readonly #values: Values;
  readonly #ecosystems: readonly Ecosystem[];
  readonly #add: boolean;

  constructor({ rendered, values, ecosystems, add }: MergerOptions) {
    this.#rendered = rendered;
    this.#values = values;
    this.#ecosystems = ecosystems;
    this.#add = add;
  }

  merge(text: string): string {
    if (text.trim() === '') return this.#rendered.toString();

    const document = Document.parse(text);
    this.#replacePlaceholders(document);
    if (this.#add) this.#addSections(document);
    this.#refreshVersions(document);
    return this.#refreshArtifacts(document.toString());
  }

  #replacePlaceholders(document: Document): void {
    const description = this.#values.get('description') ?? '';
    if (placeholdersIn(description).length === 0) {
      const missing = placeholderFor('describe what this repository does.');
      document.preamble = document.preamble.replace(missing, () => description);
    }
    for (const section of this.#rendered.sections) {
      const current = document.find(section.heading);
      if (!current || !isPlaceholder(current.body) || isPlaceholder(section.body)) continue;

      current.body = spaced(section.body, current === document.sections.at(-1));
    }
  }

  #addSections(document: Document): void {
    const numbered = document.sections.length > 0 ? document.isNumbered : this.#rendered.isNumbered;
    let position = 0;
    let added = false;
    for (const section of this.#rendered.sections) {
      const found = document.find(section.heading);
      if (found) {
        position = Math.max(position, document.sections.indexOf(found) + 1);
        continue;
      }
      insert(document, position, section);
      position += 1;
      added = true;
    }
    if (added) document.renumber(numbered);
  }

  #refreshVersions(document: Document): void {
    const matches = (this.#values.get('environment') ?? '').matchAll(VERSION_LINE);
    const current = new Map([...matches].map(([, , name, version]) => [name, version]));
    for (const section of document.sections) {
      if (!keyOf(section.heading).includes('environment')) continue;

      section.body = section.body.replace(VERSION_LINE, (_, prefix: string, name: string, version: string) => (
        `${prefix}${current.get(name) ?? version}`
      ));
    }
  }

  #refreshArtifacts(text: string): string {
    return this.#ecosystems.flatMap(({ artifacts }) => artifacts)
      .reduce((result, [pattern, name]) => result.replace(pattern, () => name), text);
  }
}

function insert(document: Document, position: number, { heading, body }: Section): void {
  const isLast = position === document.sections.length;
  if (isLast) separate(document);
  document.sections.splice(position, 0, { heading, body: spaced(body, isLast) });
}

/** Ends the text before a new last section with one empty line. */
function separate(document: Document): void {
  const last = document.sections.at(-1);
  if (last) last.body = spaced(last.body, false);
  else document.preamble = spaced(document.preamble, false);
}

function spaced(body: string, isLast: boolean): string {
  return `${body.trimEnd()}\n${isLast ? '' : '\n'}`;
}
