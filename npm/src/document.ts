import { escapeRegExp, linesOf } from './text.ts';

const NUMBER = /^(##+\s+)\d+\.\s+/;
const SUBHEADING = /^(###+ )(\d+-(\d+))\./gm;

/**
 * Headings that serve the same purpose, so that a section is not added to a
 * README that has it under another name.
 */
const ALIASES = new Map(Object.entries({
  'quickstart': ['quick start', 'getting started', 'installation', 'install', 'usage', 'execution'],
  'what each command does': ['command', 'usage', 'execution', 'quickstart'],
  'github actions': ['github action', 'usage'],
  'development': ['contributing', 'readmes'],
  'environment': ['common environment', 'requirements', 'prerequisites'],
  'installation': ['install', 'setup', 'quickstart', 'quick start', 'getting started'],
  'execution': ['usage', 'run', 'quickstart', 'quick start', 'getting started'],
  'unit test': ['test'],
  'static code analysis': ['lint'],
  'type checks': ['type check'],
  'build': ['packaging'],
}));

export interface Section {
  heading: string;
  body: string;
}

/** A README split at its `##` headings. */
export class Document {
  preamble: string;
  sections: Section[];

  static parse(text: string): Document {
    const document = new Document({ preamble: '', sections: [] });
    let comment = false;
    let fence = false;
    for (const line of linesOf(text)) {
      const last = document.sections.at(-1);
      if (!comment && /^\s*(?:```|~~~)/.test(line)) fence = !fence;
      if (!comment && !fence && /^##\s/.test(line)) document.sections.push({ heading: line, body: '' });
      else if (last) last.body += line;
      else document.preamble += line;
      if (!fence) comment = staysInComment(line, comment);
    }
    return document;
  }

  constructor({ preamble, sections }: { preamble: string; sections: Section[] }) {
    this.preamble = preamble;
    this.sections = sections;
  }

  toString(): string {
    return this.preamble + this.sections.map(({ heading, body }) => heading + body).join('');
  }

  /** The section with this heading, or else one with the same purpose. */
  find(heading: string): Section | undefined {
    const wanted = keyOf(heading);
    const keys = this.sections.map((section) => keyOf(section.heading));
    const patterns = [wanted, ...ALIASES.get(wanted) ?? []].map((name) => new RegExp(`^${escapeRegExp(name)}s?\\b`));
    const index = [keys.indexOf(wanted), ...patterns.map((pattern) => keys.findIndex((key) => pattern.test(key)))]
      .find((position) => position >= 0);
    return index === undefined ? undefined : this.sections[index];
  }

  get isNumbered(): boolean {
    return this.sections.some(({ heading }) => NUMBER.test(heading));
  }

  /** Numbers the headings from 1, or takes the numbers away, and keeps the links to them intact. */
  renumber(numbered: boolean): void {
    const moved = new Map<string, string>();
    for (const [index, section] of this.sections.entries()) {
      const old = section.heading;
      const bare = old.replace(NUMBER, '$1');
      section.heading = numbered ? bare.replace(/^##\s+/, `## ${index + 1}. `) : bare;
      moved.set(anchor(old), anchor(section.heading));
      section.body = section.body.replace(SUBHEADING, (_, marker: string, was: string, number: string) => {
        moved.set(was, `${index + 1}-${number}`);
        return numbered ? `${marker}${index + 1}-${number}.` : marker;
      });
    }
    this.#relink(new Map([...moved].filter(([old, now]) => old !== now)));
  }

  #relink(moved: ReadonlyMap<string, string>): void {
    if (moved.size === 0) return;

    const link = (text: string): string => (
      text.replace(/\]\(#([^()\s]+)\)/g, (_, id: string) => `](#${targetOf(id, moved)})`)
    );
    this.preamble = link(this.preamble);
    for (const section of this.sections) section.body = link(section.body);
  }
}

/** A heading without its number, in lower case. */
export function keyOf(heading: string): string {
  return heading.replace(NUMBER, '$1').replace(/^##+\s+/, '').trim().toLowerCase();
}

/** Whether the text after a line is still part of an HTML comment. */
function staysInComment(line: string, comment: boolean): boolean {
  const [opening, closing] = [line.lastIndexOf('<!--'), line.lastIndexOf('-->')];
  return opening === closing ? comment : opening > closing;
}

/** A subheading is known by its number only, so its title is kept. */
function targetOf(id: string, moved: ReadonlyMap<string, string>): string {
  const number = /^\d+-\d+(?=-)/.exec(id)?.[0] ?? '';
  const changed = moved.get(number);
  return moved.get(id) ?? (changed === undefined ? id : `${changed}${id.slice(number.length)}`);
}

/** The id GitHub gives a heading. */
function anchor(heading: string): string {
  return heading.replace(/^#+\s+/, '').trim().toLowerCase().replace(/[^\p{L}\p{M}\p{Nd}\p{Pc}\- ]/gu, '')
    .replaceAll(' ', '-');
}
