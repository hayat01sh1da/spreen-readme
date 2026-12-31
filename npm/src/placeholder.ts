import { linesOf } from './text.ts';

const START = '_TODO: ';

/** Stands in for what the repository does not say about itself. */
export function placeholderFor(what: string): string {
  return `${START}${what}_`;
}

export function placeholdersIn(text: string): string[] {
  return split(text).found;
}

/** Whether the text holds nothing but placeholders. */
export function isPlaceholder(text: string): boolean {
  return split(text).rest.trim() === '';
}

/** The text around the placeholders, and the placeholders. A placeholder ends on the line it starts on. */
function split(text: string): { rest: string; found: string[] } {
  let rest = '';
  const found: string[] = [];
  for (const line of linesOf(text)) {
    let position = 0;
    for (;;) {
      const start = line.indexOf(START, position);
      const stop = start < 0 ? -1 : endOf(line, start + START.length);
      if (stop < 0) break;

      rest += line.slice(position, start);
      found.push(line.slice(start, stop));
      position = stop;
    }
    rest += line.slice(position);
  }
  return { rest, found };
}

/** The position after the underscore that ends a placeholder, -1 when there is none. */
function endOf(line: string, from: number): number {
  const stop = /_(?=\s|$)/g;
  stop.lastIndex = from;
  return stop.test(line) ? stop.lastIndex : -1;
}
