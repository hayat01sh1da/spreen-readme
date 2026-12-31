## Supported Versions

- Only the latest release of each package is supported: the RubyGems gem [`spreen-readme`](https://rubygems.org/gems/spreen-readme), the PyPI library [`spreen-readme`](https://pypi.org/project/spreen-readme/) and the npm package [`spreen-readme`](https://www.npmjs.com/package/spreen-readme).
- Fixes land on `master` first and ship in the next `ruby-vX.Y.Z` / `python-vX.Y.Z` / `npm-vX.Y.Z` release; historical tags and forks do not receive backports.

## Ecosystem & Compatibility

| Component            | Version(s) / Tooling                       | Notes                                                                              |
| -------------------- | ------------------------------------------ | ---------------------------------------------------------------------------------- |
| OS baseline          | WSL (Ubuntu 25.10)                         | Development environment; the packages themselves are OS independent.               |
| RubyGems gem         | Ruby >= 3.4 (`required_ruby_version`)      | Standard library only — the gem declares no runtime dependencies.                  |
| Ruby toolchain       | Ruby 4.1.0 (`RubyGem/.ruby-version`)       | Development and CI interpreter; Bundler resolves the development gems.             |
| PyPI library         | CPython >= 3.10 (`requires-python`)        | Standard library only — the library declares no runtime dependencies.              |
| Python toolchain     | CPython 3.15.3 (`PyPI/.python-version`)    | Development and CI interpreter; `requirements.txt` pins the development libraries. |
| npm package          | Node.js v26.15.1 (`.node-version`)         | Runs on Node.js 22.18 or later; no runtime dependencies.                           |

## Release Integrity

- All packages publish through **Trusted Publishing / Trusted Publishers (OIDC)** from the tagged release workflows, so no long-lived API tokens exist to leak.
- The gem sets `rubygems_mfa_required`, so a manual push additionally requires MFA.
- Release workflows run only on `ruby-v*` / `python-v*` / `npm-v*` tag pushes; the PyPI and npm OIDC grants are confined to the dedicated `pypi` and `npm` deployment environments.

## Backward Compatibility

- The `readme-update` CLI flags remain stable within a major version. Breaking changes to flags or to the library API bump the major version and are documented in [CHANGELOG.md](./CHANGELOG.md).
- The packages are not tested on interpreter majors below the declared floors, and we do not backport security fixes to them.

## Reporting a Vulnerability

Please report issues privately via **GitHub Security Advisory** (preferred) — open through the repository’s **Security → Report a vulnerability** workflow.

Acknowledgement occurs and status updates follow as soon as possible.  
After remediation we publish guidance alongside required dependency updates.
