# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).  
One repository hosts three packages, so releases are tagged per ecosystem (`ruby-vX.Y.Z` for the RubyGems gem, `python-vX.Y.Z` for the PyPI library, `npm-vX.Y.Z` for the npm package).

## [2.0.0] - 2027-01-02

The second major release of the RubyGems gem, the PyPI library and the npm package. Existing commands keep working. Library methods with several arguments now take them by name, which breaks some existing calls.

### 1. Changed

- **Breaking (library):** methods with more than one argument take all of them by name, so that a call says what each value is. The commands and their options are unchanged.
  - RubyGems: `SpreenReadme::Content.new(repository:, projects:)`, `Merger.new(rendered:, values:, ecosystems:, add:)` and the other classes behind `Application`, which itself took its arguments by name already.
  - PyPI: the same classes, and `Application.run(path='.', check=True)` and `Application` no longer accept positional arguments.
  - npm: `CLI.start({ argv, streams })` instead of positional arguments.

## [1.0.0] (RubyGem and PyPI) - 2026-12-31

The first stable release of the RubyGems gem and the PyPI library, next to the npm package 1.0.0. Their code is the same as in 0.1.0.

### 1. Changed

- The commands, their options and the public API are stable: a breaking change comes with a new major version only.
- PyPI lists the library as `Production/Stable` instead of `Beta`.

## [1.0.0] (npm) - 2026-12-31

The first release of the npm package. The RubyGems gem and the PyPI library are unchanged.

### 1. Added

- The npm package `spreen-readme` with the same command, `readme-update`, options and output as the RubyGems gem and the PyPI library.
- A library with type definitions, published as ES modules for Node.js 22.18 or later. It has no runtime dependencies.
- Release automation: `.github/workflows/release--npm.yml` publishes on `npm-v*` tags through npm trusted publishing, with the OIDC grant isolated in an `npm`-environment publish job.

## [0.1.0] - 2026-12-31

The first release of both packages.

### 1. Added

- `readme-update` creates the README at the root and the ones of Ruby, Python and Node.js directories from the files of the repository, with placeholders for what they do not say (Ruby and Python).
- In existing READMEs it refreshes versions, package file names, badges and placeholders, and leaves everything else as written.
- `--template` and `--directory-template` replace the built-in formats, `--root-only` limits the run to the root, and `--check` reports without changing anything.
- Ruby gem packaging: `SpreenReadme` module under `RubyGem/lib/`, `require 'spreen-readme'` shim, `spreen-readme.gemspec`, `exe/readme-update`, and RBS signatures shipped in the gem.
- Python packaging: `spreen_readme` package under `PyPI/src/`, full PyPI metadata in `pyproject.toml`, `readme-update` console script, and the `py.typed` marker.
- `readme-update` CLI with `--path` (default: `.`), `--version` and `--help`, replacing the interactive `rake update_readme` / `invoke update_readme` tasks as the packaged entry point (Ruby and Python).
- Release automation: `RubyGem/Rakefile` defines the Bundler gem tasks with the `ruby-` tag prefix, `.github/workflows/release--rubygem.yml` publishes via RubyGems Trusted Publishing on `ruby-v*` tags, and `.github/workflows/release--pypi.yml` publishes via PyPI Trusted Publishers on `python-v*` tags with the OIDC grant isolated in a `pypi`-environment publish job.
- Ecosystem-scoped toolchain version files `RubyGem/.ruby-version` and `PyPI/.python-version`, alongside the repository-root ones; `ruby/setup-ruby` resolves the Ruby version from the former during the release run.
- CLI test suites in both ecosystems (`RubyGem/test/cli_test.rb`, `PyPI/test/test_cli.py`) covering the default run, `--path`, `--version`, `--help` and unknown-option handling.

### 2. Changed

- Named the packages **`spreen-readme`** per the `spreen-<function>` family naming, following the repository rename from `readme-updaters`: RubyGem `spreen-readme` (`SpreenReadme`), PyPI `spreen-readme` (`spreen_readme`), CLI `readme-update`.
- Renamed the ecosystem directories and workflow prefixes — `ruby/` → `RubyGem/` (`Ruby - *` → `RubyGem - *` workflows) and `python/` → `PyPI/` (`Python - *` → `PyPI - *`) — aligning the CI and daily-update workflows with the `rubygem--release.yml` / `pypi--release.yml` release-workflow convention.
- `RubyGem/.rubocop.yml` targets Ruby 3.4 to match the gemspec's `required_ruby_version` (was 4.0, the development toolchain version), and allows rbs-inline `#:` annotations.
- `RubyGem/Steepfile` type-checks `lib` instead of `src` and loads the `optparse` signatures for the CLI.
- Renamed `LICENSE` to `LICENSE.txt` and vendored a copy into each ecosystem directory so both packages ship their licence.
- The daily dependency-update workflows operate on the renamed directories and mirror the dependency versions into the per-ecosystem READMEs.
- Renamed the GitHub Actions workflows to the job-first naming convention: files `<ecosystem>--<job>.yml` -> `<job>--<ecosystem>.yml` (e.g. `ci--pypi.yml`) and workflow names `<Ecosystem> - <Job>` -> `<Job> - <Ecosystem>` (e.g. `CI - PyPI`), with the README status badges updated to match.
- The release workflows are now `release--rubygem.yml` and `release--pypi.yml`; the RubyGems and PyPI Trusted Publishers are registered against the new filenames.
- The `Release - RubyGem` workflow declares the `rubygems` environment, so gem releases are listed under the GitHub deployments like the PyPI ones.
- The daily workflows run [`runtime-and-dependency-bump-action`](https://github.com/hayat01sh1da/runtime-and-dependency-bump-action) instead of the shell scripts under `.github/scripts/`, which are removed.

### 3. Removed

- Flat `ruby/src/` and `python/src/` script layouts and the interactive Rake/Invoke tasks (superseded by the packages and the CLI above); the `invoke` dependency is gone.
