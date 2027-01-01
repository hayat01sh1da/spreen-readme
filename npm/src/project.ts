import type { Ecosystem } from './ecosystem/base.ts';
import { Node } from './ecosystem/node.ts';
import { Python } from './ecosystem/python.ts';
import { Ruby } from './ecosystem/ruby.ts';
import type { Repository } from './repository.ts';
import { byBytes } from './text.ts';

const ECOSYSTEMS = [Ruby, Python, Node];

/** A directory that holds the manifest of at least one language. */
export class Project {
  readonly directory: string;
  readonly ecosystems: readonly Ecosystem[];

  static all(repository: Repository): Project[] {
    const found = new Map<string, Ecosystem[]>();
    for (const Language of ECOSYSTEMS) {
      for (const directory of repository.directoriesWith(Language.MANIFEST)) {
        found.set(directory, [...found.get(directory) ?? [], new Language({ repository, directory })]);
      }
    }
    return [...found].sort(([one], [other]) => byBytes(one, other))
      .map(([directory, ecosystems]) => new Project({ directory, ecosystems }));
  }

  constructor({ directory, ecosystems }: { directory: string; ecosystems: readonly Ecosystem[] }) {
    this.directory = directory;
    this.ecosystems = ecosystems;
  }

  get isRoot(): boolean {
    return this.directory === '.';
  }

  get packages(): Ecosystem[] {
    return this.ecosystems.filter((ecosystem) => ecosystem.package);
  }

  get description(): string {
    return this.ecosystems.map(({ description }) => description).find(Boolean) ?? '';
  }

  get languages(): string {
    return this.ecosystems.map(({ language }) => language).join(' and ');
  }
}
