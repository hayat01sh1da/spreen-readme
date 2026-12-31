## 1. Environment

- Python 3.15.3
- pip 26.3.1

## 2. Installation

```command
$ pipx install spreen-readme
```

(`pip install spreen-readme` works too if you prefer managing the environment yourself.) Requires Python 3.10+.

For development, install the dependencies via requirements.txt:

```command
$ pip install -r requirements.txt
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

As a library:

```python
from spreen_readme import Application

application = Application.run(path='.')
application.created       # => ['README.md']
application.updated       # => ['RubyGem/README.md']
application.placeholders  # => {'README.md': 3}
```

The package ships `py.typed`.

## 4. Unit Test

```command
$ pytest
```

## 5. Static Code Analysis

```command
$ flake8 .
$ autoflake8 --in-place --remove-duplicate-keys --remove-unused-variables --recursive .
$ autopep8 --in-place --aggressive --aggressive --recursive .
```

## 6. Type Checks

```command
$ mypy .
```

## 7. Build & Release

```command
$ python -m build
$ twine check dist/*
$ pipx install ./dist/spreen_readme-1.0.0-py3-none-any.whl
```

Releases are tagged `python-vX.Y.Z`; update [CHANGELOG.md](../CHANGELOG.md) with every release.
