import type { Repository } from './repository.ts';
import { htmlCode } from './text.ts';

const PATHS = ['action.yml', 'action.yaml'];

type Inputs = Map<string, Map<string, string>>;

/** The inputs of the GitHub Action a repository publishes. */
export class Action {
  readonly #repository: Repository;
  readonly #text: string;

  constructor(repository: Repository) {
    this.#repository = repository;
    this.#text = PATHS.map((path) => repository.read(path)).find(Boolean) ?? '';
  }

  /** Empty when the repository holds no action. */
  get section(): string {
    if (!this.#text || !this.#repository.slug) return '';

    const inputs = inputsOf(this.#text);
    return [this.#usage(inputs), tableOf(inputs)].filter(Boolean).join('\n');
  }

  #usage(inputs: Inputs): string {
    const required = [...inputs].filter(([, fields]) => fields.get('required') === 'true');
    return [
      '```yaml\n', `- uses: ${this.#repository.slug}@${this.#repository.tag || 'v1'}\n`,
      ...(required.length > 0 ? ['  with:\n'] : []), ...required.map(([name]) => `    ${name}: # required\n`), '```\n',
    ].join('');
  }
}

function tableOf(inputs: Inputs): string {
  if (inputs.size === 0) return '';

  const rows = [...inputs].map(([name, fields]) => {
    const value = fields.get('default');
    return `|\`${name}\` |${value ? code(value) : '-'} |${cell(fields.get('description') ?? '')} |\n`;
  });
  return `|Input |Default |Description |\n|:-|:-|:-|\n${rows.join('')}`;
}

/** Markdown for a table cell. A pipe that is already escaped counts as one. */
function cell(text: string): string {
  return text.replaceAll('\\|', '|').split(/(`[^`]*`)/).map((part) => {
    const quoted = part.startsWith('`') && part.length > 1;
    return quoted && part.includes('|') ? code(part.slice(1, -1)) : part.replaceAll('|', '&#124;');
  }).join('');
}

function code(text: string): string {
  return /[|`]/.test(text) ? htmlCode(text) : `\`${text}\``;
}

/** The part of YAML that action metadata uses: two nested levels of plain, quoted and folded values. */
function inputsOf(text: string): Inputs {
  const found: Inputs = new Map();
  let fields = new Map<string, string>();
  let field = '';
  for (const line of (/^inputs:[^\n]*\n([^]*?)(?=^\S|(?![^]))/m.exec(text)?.[1] ?? '').split('\n')) {
    const name = /^ {2}([\w-]+):/.exec(line)?.[1];
    const [, key, value = ''] = /^ {4}([\w-]+):\s*(.*)$/.exec(line) ?? [];
    const more = /^ {6,}(\S.*)$/.exec(line)?.[1];
    if (name) {
      fields = new Map();
      found.set(name, fields);
    } else if (key) {
      field = key;
      fields.set(field, scalar(value));
    } else if (more) {
      fields.set(field, `${fields.get(field) ?? ''} ${more}`.trim());
    }
  }
  return found;
}

function scalar(value: string): string {
  if (/^[>|][+-]?$/.test(value)) return '';

  return /^(["'])(.*)\1$/.exec(value)?.[2] ?? value;
}
