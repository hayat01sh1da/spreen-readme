import type { Values } from './content.ts';
import { Document } from './document.ts';
import { placeholderFor } from './placeholder.ts';

const VARIABLE = /(?<!\$)\{\{\s*([\w-]+)\s*\}\}/g;

export const ROOT = `{{badges}}

# {{name}}

{{description}}

{{packages}}

## 1. Quickstart

{{quickstart}}

## 2. What Each Command Does

{{commands}}

## 3. GitHub Actions

{{action}}

## 4. Development

{{development}}
`;

export const DIRECTORY = `## 1. Environment

{{environment}}

## 2. Installation

{{installation}}

## 3. Execution

{{execution}}

## 4. Unit Test

{{test}}

## 5. Static Code Analysis

{{lint}}

## 6. Type Checks

{{types}}

## 7. Build

{{build}}
`;

/** For a repository whose project is at the root. */
export const ROOT_PROJECT = `{{badges}}

# {{name}}

{{description}}

{{packages}}

${DIRECTORY}
## 8. GitHub Actions

{{action}}

## 9. Development

{{development}}
`;

/**
 * Fills the `{{variables}}` of a README. Unknown variables become placeholders,
 * and a section that turns out empty is left out.
 */
export function render({ template, values }: { template: string; values: Values }): Document {
  const document = Document.parse(template);
  const numbered = document.isNumbered;
  document.preamble = fill(document.preamble, values);
  document.sections = document.sections.flatMap(({ heading, body }) => {
    const filled = { heading: fill(heading, values), body: fill(body, values) };
    return filled.body !== body && filled.body.trim() === '' ? [] : [filled];
  });
  document.renumber(numbered);
  const last = document.sections.at(-1);
  if (last) last.body = `${last.body.trimEnd()}\n`;
  return document;
}

function fill(text: string, values: Values): string {
  if (text.search(VARIABLE) < 0) return text;

  const filled = text.replace(VARIABLE, (_, name: string) => (
    (values.get(name) ?? placeholderFor(`${name}.`)).trimEnd()
  )).replace(/\n{3,}/g, '\n\n');
  return text.startsWith('\n') ? filled : filled.replace(/^\n+/, '');
}
