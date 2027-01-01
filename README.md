[![Actions Status: CI - npm](https://github.com/hayat01sh1da/spreen-readme/workflows/CI%20-%20npm/badge.svg)](https://github.com/hayat01sh1da/spreen-readme/actions?query=workflow%3A%22CI%20-%20npm%22)
[![Actions Status: CI - PyPI](https://github.com/hayat01sh1da/spreen-readme/workflows/CI%20-%20PyPI/badge.svg)](https://github.com/hayat01sh1da/spreen-readme/actions?query=workflow%3A%22CI%20-%20PyPI%22)
[![Actions Status: CI - RubyGem](https://github.com/hayat01sh1da/spreen-readme/workflows/CI%20-%20RubyGem/badge.svg)](https://github.com/hayat01sh1da/spreen-readme/actions?query=workflow%3A%22CI%20-%20RubyGem%22)
[![Actions Status: CodeQL](https://github.com/hayat01sh1da/spreen-readme/workflows/CodeQL/badge.svg)](https://github.com/hayat01sh1da/spreen-readme/actions?query=workflow%3A%22CodeQL%22)
[![Actions Status: Daily Dependencies Update - npm](https://github.com/hayat01sh1da/spreen-readme/workflows/Daily%20Dependencies%20Update%20-%20npm/badge.svg)](https://github.com/hayat01sh1da/spreen-readme/actions?query=workflow%3A%22Daily%20Dependencies%20Update%20-%20npm%22)
[![Actions Status: Daily Dependencies Update - PyPI](https://github.com/hayat01sh1da/spreen-readme/workflows/Daily%20Dependencies%20Update%20-%20PyPI/badge.svg)](https://github.com/hayat01sh1da/spreen-readme/actions?query=workflow%3A%22Daily%20Dependencies%20Update%20-%20PyPI%22)
[![Actions Status: Daily Dependencies Update - RubyGem](https://github.com/hayat01sh1da/spreen-readme/workflows/Daily%20Dependencies%20Update%20-%20RubyGem/badge.svg)](https://github.com/hayat01sh1da/spreen-readme/actions?query=workflow%3A%22Daily%20Dependencies%20Update%20-%20RubyGem%22)
[![Actions Status: Daily README Update](https://github.com/hayat01sh1da/spreen-readme/workflows/Daily%20README%20Update/badge.svg)](https://github.com/hayat01sh1da/spreen-readme/actions?query=workflow%3A%22Daily%20README%20Update%22)
[![Actions Status: Daily Runtime Update - npm](https://github.com/hayat01sh1da/spreen-readme/workflows/Daily%20Runtime%20Update%20-%20npm/badge.svg)](https://github.com/hayat01sh1da/spreen-readme/actions?query=workflow%3A%22Daily%20Runtime%20Update%20-%20npm%22)
[![Actions Status: Daily Runtime Update - PyPI](https://github.com/hayat01sh1da/spreen-readme/workflows/Daily%20Runtime%20Update%20-%20PyPI/badge.svg)](https://github.com/hayat01sh1da/spreen-readme/actions?query=workflow%3A%22Daily%20Runtime%20Update%20-%20PyPI%22)
[![Actions Status: Daily Runtime Update - RubyGem](https://github.com/hayat01sh1da/spreen-readme/workflows/Daily%20Runtime%20Update%20-%20RubyGem/badge.svg)](https://github.com/hayat01sh1da/spreen-readme/actions?query=workflow%3A%22Daily%20Runtime%20Update%20-%20RubyGem%22)

# spreen-readme

<img src="./assets/spreen-readme-icon.svg" align="center" width="300" alt="spreen-readme: an origami falcon stooping across an ink-blue stone, a stale README page drifting ahead of its dive and its lines left settled into order in its wake" />

## 1. Overview

**spreen-readme** — the falcon's stoop, then the preen — creates the READMEs a repository is missing and keeps the facts in them current.  
It ships as a RubyGems gem, a PyPI library and an npm package, all installing the same `readme-update` CLI.

The icon tells the story: the origami falcon (隼 /hayabusa/) mid-stoop across the ink-blue stone, a stale README page drifting out of date ahead of its dive and its lines left flush and in order in the wake — the documentation, settled.  
The full legend behind the `spreen` name is told in [spreen-wiki's README](https://github.com/hayat01sh1da/spreen-wiki#1-origin-of-the-name).

```command
$ readme-update
Created: README.md
Updated: RubyGem/README.md
To fill in: README.md (3 TODO)
```

Part of the `spreen-*` toolchain ([spreen-wiki](https://github.com/hayat01sh1da/spreen-wiki), [spreen-pr](https://github.com/hayat01sh1da/spreen-pr), [spreen-tracks](https://github.com/hayat01sh1da/spreen-tracks), [spreen-clean](https://github.com/hayat01sh1da/spreen-clean), [spreen-bump](https://github.com/hayat01sh1da/spreen-bump), spreen-readme): tools that take something scattered and return it settled.

## 2. Installation

Install from any of the three ecosystems — the CLI is identical:

```command
$ gem install spreen-readme
```

```command
$ pipx install spreen-readme
```

(`pip install spreen-readme` works too if you prefer managing the environment yourself.)

```command
$ npm install --global spreen-readme
```

## 3. Usage

```command
$ readme-update [options]
```

- `--path DIR` sets the repository to update (default: the current directory).
- `--template PATH` and `--directory-template PATH` replace the built-in formats of the README at the root and of the ones in the language directories.
- `--root-only` leaves the READMEs of the language directories alone.
- `--check` changes nothing and exits with 1 when a README is missing or out of date.
- `--version` prints the version; `--help` prints the usage.

All packages also expose the logic as a library — see the per-language READMEs below.

## 4. What It Writes

Everything is read from the files of the repository; nothing of the project is executed and nothing is sent anywhere.

### 4-1. Missing READMEs

- **At the root**: badges, name, description, packages, quickstart, commands, GitHub Action and development links, as in [spreen-bump](https://github.com/hayat01sh1da/spreen-bump#readme).
- **In each directory with a `Gemfile`, gemspec, `requirements.txt`, `pyproject.toml` or `package.json`**: environment, installation, execution, tests, static analysis, type checks and build, as in [spreen-bump's gem](https://github.com/hayat01sh1da/spreen-bump/tree/master/RubyGem#readme).

A section that does not apply is left out.  
What the repository does not say becomes a placeholder such as `_TODO: describe what this repository does._`, and the run counts them.

### 4-2. Existing READMEs

What you wrote stays. Only these parts change:

- the Ruby, Bundler, Python and Node.js versions in the Environment section
- versions in package file names, such as `spreen-readme-1.0.0.gem`
- the badges of this repository's workflows: missing ones are added, and the ones of deleted workflows removed
- placeholders, once the repository has the answer

### 4-3. Templates

A template is a README with variables. With one, an existing README also gets the sections it is missing; its headings are then renumbered and the links to them inside the file follow.

```markdown
# {{name}}

{{description}}

## 1. Setup

{{installation}}
```

|Where |Variables |
|:-|:-|
|Everywhere |`name`, `description`, `repository` |
|Root |`badges`, `packages`, `quickstart`, `commands`, `action`, `development` |
|Language directories, and the root when it holds a project |`environment`, `installation`, `execution`, `test`, `lint`, `types`, `build` |

Any other variable becomes a placeholder.

### 4-4. Supported Frameworks

All packages recognise these frameworks and write their commands into new READMEs and templates:

|Language |Framework |Recognised by |Execution |Tests |
|:-|:-|:-|:-|:-|
|Ruby |Ruby on Rails |`bin/rails` |`bin/rails server` |`bin/rails test`, or `bundle exec rspec` with RSpec |
|Python |Django |`manage.py` |`python manage.py runserver` |`python manage.py test`, or `pytest` with pytest |

Node.js frameworks such as Next.js need no support of their own: the commands come from the `scripts` in `package.json`.  
With any other framework, such as Sinatra or Flask, the project is treated as plain Ruby or Python, and what cannot be read from its files becomes a placeholder.

## 5. GitHub Actions

[README Update](https://github.com/hayat01sh1da/readme-update-action) runs the command in a workflow and opens a pull request with the changes.

## 6. Development

- Common environment: WSL (Ubuntu 25.10)
- [Ruby README](./RubyGem/README.md) / [Ruby sources](./RubyGem/)
- [Python README](./PyPI/README.md) / [Python sources](./PyPI/)
- [Node.js README](./npm/README.md) / [Node.js sources](./npm/)
