## 1. Environment

- Node.js v26.15.1
- pnpm 12.31.0

## 2. Installation

```command
$ npm install --global spreen-readme
```

Or run it without installing: `npx --package spreen-readme readme-update`.  
Requires Node.js 22.18 or later.

For development, install the dependencies with pnpm:

```command
$ pnpm install
```

## 3. Execution

```command
$ readme-update --path path/to/your-repo
Created: README.md
Updated: RubyGem/README.md
To fill in: README.md (3 TODO)
```

|Option |Description |
|:-|:-|
|`--path DIR` |Repository to update (default: `.`) |
|`--template PATH` |Template of the README at the root |
|`--directory-template PATH` |Template of the READMEs of the language directories |
|`--root-only` |Leave the READMEs of the language directories alone |
|`--check` |Change nothing; exit with 1 when a README is missing or out of date |

As a library (ES modules, with type definitions):

```ts
import { Application } from 'spreen-readme';

const application = Application.run({ path: '.' });
application.created;      // => ["README.md"]
application.updated;      // => ["RubyGem/README.md"]
application.placeholders; // => Map { "README.md" => 3 }
```

## 4. Unit Test

```command
$ pnpm test
```

## 5. Static Code Analysis

```command
$ pnpm lint
```

## 6. Type Checks

```command
$ pnpm typecheck
```

## 7. Build & Release

```command
$ pnpm pack
$ npm install --global ./spreen-readme-1.0.0.tgz
```

Releases are tagged `npm-vX.Y.Z`; update [CHANGELOG.md](https://github.com/hayat01sh1da/spreen-readme/blob/master/CHANGELOG.md) with every release.
