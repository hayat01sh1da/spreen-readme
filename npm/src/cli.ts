import { appendFileSync } from 'node:fs';
import { Application } from './application.ts';
import type { ApplicationOptions } from './application.ts';
import { SpreenReadmeError } from './error.ts';
import { OptionParser, ParseError } from './option-parser.ts';
import type { Streams } from './streams.ts';
import { isSystemError } from './system-error.ts';
import { VERSION } from './version.ts';

/** Command line interface behind the `readme-update` executable. */
export class CLI {
  readonly #argv: readonly string[];
  readonly #streams: Streams;
  readonly #parser: OptionParser;
  readonly #options: ApplicationOptions = {};
  #action = (): number => this.#updateReadmes();

  /** Returns the exit status. */
  static start({ argv = process.argv.slice(2), streams = process }: {
    argv?: readonly string[]; streams?: Streams;
  } = {}): number {
    return new CLI({ argv, streams }).run();
  }

  constructor({ argv, streams = process }: { argv: readonly string[]; streams?: Streams }) {
    this.#argv = argv;
    this.#streams = streams;
    this.#parser = this.#createParser();
  }

  run(): number {
    try {
      const rest = this.#parser.parse(this.#argv);
      if (rest.length > 0) throw new SpreenReadmeError(`Unexpected arguments: ${rest.join(' ')}`);

      return this.#action();
    } catch (error) {
      if (error instanceof SpreenReadmeError || error instanceof ParseError || isSystemError(error)) {
        this.#streams.stderr.write(`${error.message}\n`);
        return 1;
      }
      throw error;
    }
  }

  #updateReadmes(): number {
    const application = Application.run(this.#options);
    this.#report(application);
    writeOutputs({
      changed: application.isChanged,
      placeholders: [...application.placeholders.values()].reduce((sum, count) => sum + count, 0),
    });
    return this.#options.check && application.isChanged ? 1 : 0;
  }

  #report({ created, updated, notices, placeholders, isChanged }: Application): void {
    const [missing, outdated] = this.#options.check ? ['Missing', 'Out of date'] : ['Created', 'Updated'];
    const lines = [
      ...created.map((path) => `${missing}: ${path}`),
      ...updated.map((path) => `${outdated}: ${path}`),
      ...(isChanged ? [] : ['Every README is up to date.']),
      ...notices.map((notice) => `Note: ${notice}`),
      ...[...placeholders].map(([path, count]) => `To fill in: ${path} (${count} TODO)`),
    ];
    this.#print(`${lines.join('\n')}\n`);
  }

  #print(text: string): number {
    this.#streams.stdout.write(text);
    return 0;
  }

  #createParser(): OptionParser {
    const parser = new OptionParser('Usage: readme-update [options]');
    return parser
      .on({
        flag: '--path DIR',
        description: 'Repository to update (default: .)',
        handler: (value) => { this.#options.path = value; },
      })
      .on({
        flag: '--template PATH',
        description: 'Template of the README at the root',
        handler: (value) => { this.#options.template = value; },
      })
      .on({
        flag: '--directory-template PATH',
        description: 'Template of the READMEs of the language directories',
        handler: (value) => { this.#options.directoryTemplate = value; },
      })
      .on({
        flag: '--root-only',
        description: 'Leave the READMEs of the language directories alone',
        handler: () => { this.#options.rootOnly = true; },
      })
      .on({
        flag: '--check',
        description: 'Change nothing; exit with 1 when a README is missing or out of date',
        handler: () => { this.#options.check = true; },
      })
      .on({
        flag: '--version',
        description: 'Print the version',
        handler: () => { this.#action = () => this.#print(`${VERSION}\n`); },
      })
      .on({
        flag: '-h, --help',
        description: 'Print this help',
        handler: () => { this.#action = () => this.#print(parser.toString()); },
      });
  }
}

/** Step outputs for the workflow that runs the command. */
function writeOutputs(outputs: Record<string, number | boolean>): void {
  const path = process.env.GITHUB_OUTPUT;
  if (path) appendFileSync(path, Object.entries(outputs).map(([key, value]) => `${key}=${String(value)}\n`).join(''));
}
