import { Action } from './action.ts';
import { Badges } from './badges.ts';
import type { Ecosystem } from './ecosystem/base.ts';
import { placeholderFor } from './placeholder.ts';
import type { Project } from './project.ts';
import type { Repository } from './repository.ts';

export type Values = Map<string, string>;

/**
 * The values of the template variables. An empty value means that the part
 * does not apply; a missing one is a placeholder.
 */
export class Content {
  readonly #repository: Repository;
  readonly #projects: readonly Project[];

  constructor({ repository, projects }: { repository: Repository; projects: readonly Project[] }) {
    this.#repository = repository;
    this.#projects = projects;
  }

  get root(): Values {
    const own = this.#projects.find(({ isRoot }) => isRoot);
    return new Map([
      ...this.#common(),
      ['badges', new Badges(this.#repository).lines.join('')],
      ['packages', this.#packages()],
      ['quickstart', this.#quickstart()],
      ['commands', this.#commands()],
      ['action', new Action(this.#repository).section],
      ['development', this.#development()],
      ...(own ? valuesOf(own) : []),
    ]);
  }

  directory(project: Project): Values {
    return new Map([...this.#common(), ...valuesOf(project)]);
  }

  #common(): [string, string][] {
    const { name, slug } = this.#repository;
    const description = this.#projects.map((project) => project.description).find(Boolean);
    return [
      ['name', name],
      ['repository', slug || name],
      ['description', description ?? placeholderFor('describe what this repository does.')],
    ];
  }

  get #published(): Ecosystem[] {
    return this.#projects.flatMap(({ packages }) => packages);
  }

  get #commandNames(): string[] {
    return [...new Set(this.#published.flatMap(({ commands }) => commands))];
  }

  #packages(): string {
    const rows = this.#published.map(({ kind, package: name, commands }) => (
      `|${kind} \`${name}\` |${commands.map((command) => `\`${command}\``).join(', ') || '-'} |\n`
    ));
    return rows.length > 0 ? `|Package |Command |\n|:-|:-|\n${rows.join('')}` : '';
  }

  #quickstart(): string {
    const installs = this.#published.flatMap(({ install }) => install);
    if (installs.length === 0) return placeholderFor('show the shortest way to use this repository.');

    return [installs, this.#commandNames.map((name) => `${name} --help`)].map((commands) => shell(commands))
      .filter(Boolean).join('\n');
  }

  #commands(): string {
    return this.#commandNames.map((name, index) => (
      `### 0-${index + 1}. \`${name}\`\n\n${placeholderFor(`describe what \`${name}\` does.`)}\n`
    )).join('\n');
  }

  #development(): string {
    return [
      `- ${placeholderFor('state the common environment, such as the operating system.')}\n`,
      ...this.#projects.filter(({ isRoot }) => !isRoot).map(({ directory, languages }) => {
        const path = `./${directory}/`;
        return `- [${directory}](${path}README.md) — ${languages} sources under [${path}](${path})\n`;
      }),
      ...(this.#repository.has('CHANGELOG.md') ? ['- Release notes live in [CHANGELOG.md](./CHANGELOG.md)\n'] : []),
    ].join('');
  }
}

function valuesOf(project: Project): [string, string][] {
  const all = (select: (ecosystem: Ecosystem) => string[]): string[] => project.ecosystems.flatMap(select);
  return [
    ['environment', all(({ environment }) => environment).map((line) => `${line}\n`).join('')],
    ['installation', installation(all(({ install }) => install), all(({ setup }) => setup))],
    ['execution', shell(all(({ run }) => run), 'show how to run it.')],
    ['test', shell(all(({ test }) => test), 'show how to run the tests.')],
    ['lint', shell(all(({ lint }) => lint))],
    ['types', shell(all(({ types }) => types))],
    ['build', shell(all(({ build }) => build))],
  ];
}

function installation(install: readonly string[], setup: readonly string[]): string {
  if (install.length === 0) return shell(setup);

  return `${shell(install)}\nFor development, install the dependencies:\n\n${shell(setup)}`;
}

function shell(commands: readonly string[], missing = ''): string {
  if (commands.length === 0) return missing && placeholderFor(missing);

  return `\`\`\`command\n${commands.map((command) => `$ ${command}\n`).join('')}\`\`\`\n`;
}
