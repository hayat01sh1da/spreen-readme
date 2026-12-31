## 1. Environment

- Python 3.15.3

## 2. Installation

```command
$ pipx install spreen-readme
```

For development, install the dependencies:

```command
$ pip install -r requirements.txt
```

## 3. Execution

```command
$ readme-update --help
```

## 4. Unit Test

```command
$ pytest
```

## 5. Static Code Analysis

```command
$ flake8 .
```

## 6. Type Checks

```command
$ mypy .
```

## 7. Build

```command
$ python -m build
$ pipx install ./dist/spreen_readme-0.1.0-py3-none-any.whl
```
