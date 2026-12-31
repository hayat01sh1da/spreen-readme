/** The lines of a text, each with its line break. */
export function linesOf(text: string): string[] {
  return text === '' ? [] : text.split(/(?<=\n)/);
}

/** Orders strings by their bytes, whatever the locale. */
export function byBytes(one: string, other: string): number {
  return Buffer.compare(Buffer.from(one), Buffer.from(other));
}

/** A pattern that matches the text itself. */
export function escapeRegExp(text: string): string {
  return text.replace(/[\\^$.*+?()[\]{}|/-]/g, '\\$&');
}

/** Text as inline code in HTML, for what Markdown cannot quote inside a table. */
export function htmlCode(text: string): string {
  return `<code>${text.replace(/[^\w \t]/gu, (char) => `&#${char.codePointAt(0)};`)}</code>`;
}
