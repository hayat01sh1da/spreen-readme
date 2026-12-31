import re

import pytest
from conftest import GEM, Project

CREATED = """\
[![Actions Status: CI - Gem](https://github.com/me/neat-tool/workflows/CI%20-%20Gem/badge.svg)](https://github.com/me/neat-tool/actions?query=workflow%3A%22CI%20-%20Gem%22)

# neat-tool

Tidies things up.

|Package |Command |
|:-|:-|
|RubyGems gem `neat-tool` |`neat` |

## 1. Quickstart

```command
$ gem install neat-tool
```

```command
$ neat --help
```

## 2. What Each Command Does

### 2-1. `neat`

_TODO: describe what `neat` does._

## 3. Development

- _TODO: state the common environment, such as the operating system._
- [RubyGem](./RubyGem/README.md) — Ruby sources under [./RubyGem/](./RubyGem/)
- Release notes live in [CHANGELOG.md](./CHANGELOG.md)
"""  # noqa: E501


def test_missing_readmes_are_created(
        project: Project, capsys: pytest.CaptureFixture[str]) -> None:
    project.write(GEM)
    project.write({
        'CHANGELOG.md': '',
        '.github/workflows/ci.yml': 'name: CI - Gem\n',
        '.github/workflows/release.yml': 'name: Release - Gem\n'})

    assert project.update() == 0
    assert ('Created: README.md\nCreated: RubyGem/README.md\n'
            in capsys.readouterr().out)
    assert project.read() == CREATED


def test_directory_readmes_only_have_the_sections_that_apply(
        project: Project) -> None:
    project.write(GEM)
    project.update()

    readme = project.read('RubyGem/README.md')
    assert re.findall(r'^## .*', readme, re.MULTILINE) == [
        '## 1. Environment', '## 2. Installation', '## 3. Execution',
        '## 4. Unit Test', '## 5. Static Code Analysis', '## 6. Build']
    assert '- Ruby 4.1.0\n- Bundler 4.1.4\n' in readme
    assert '$ gem install ./neat-tool-1.2.0.gem' in readme


def test_an_empty_repository_gets_placeholders(
        project: Project, capsys: pytest.CaptureFixture[str]) -> None:
    project.update()

    assert 'To fill in: README.md (3 TODO)' in capsys.readouterr().out
    assert project.read().startswith(
        '# neat-tool\n\n_TODO: describe what this repository does._\n\n'
        '## 1. Quickstart\n')


def test_a_second_run_changes_nothing(
        project: Project, capsys: pytest.CaptureFixture[str]) -> None:
    project.write(GEM)
    project.update()
    capsys.readouterr()
    project.update()

    assert capsys.readouterr().out.startswith('Every README is up to date.\n')


def test_only_facts_change_in_an_existing_readme(project: Project) -> None:
    project.write(GEM)
    project.write({'RubyGem/README.md': (
        '## 1. Environment\n\n- Ruby 3.4.1\n- Docker 29\n\n## 2. My Build\n\n'
        'Mine.\n$ gem install ./neat-tool-0.9.0.gem\n')})
    project.update()

    assert project.read('RubyGem/README.md') == (
        '## 1. Environment\n\n- Ruby 4.1.0\n- Docker 29\n\n## 2. My Build\n\n'
        'Mine.\n$ gem install ./neat-tool-1.2.0.gem\n')


def test_a_placeholder_is_filled_once_the_answer_is_known(
        project: Project) -> None:
    project.update()
    project.write(GEM)
    project.update()

    assert '# neat-tool\n\nTidies things up.\n' in project.read()
    assert ('## 1. Quickstart\n\n```command\n$ gem install neat-tool\n'
            in project.read())


def test_windows_line_endings_are_kept(project: Project) -> None:
    project.write(GEM)
    project.write({'README.md': '# neat\r\n\r\n$ ./neat-tool-0.9.0.gem\r\n'})
    project.update()

    assert project.read() == '# neat\r\n\r\n$ ./neat-tool-1.2.0.gem\r\n'


def test_a_directory_below_a_documented_one_is_left_alone(
        project: Project) -> None:
    project.write({'python/README.md': 'Exercises\n',
                   'python/one/requirements.txt': 'pytest\n'})
    project.update()

    assert not project.exists('python/one/README.md')


def test_check_changes_nothing(
        project: Project, capsys: pytest.CaptureFixture[str]) -> None:
    project.write(GEM)

    assert project.update('--check') == 1
    assert 'Missing: README.md' in capsys.readouterr().out
    assert not project.exists('README.md')


def test_root_only(project: Project) -> None:
    project.write(GEM)
    project.update('--root-only')

    assert not project.exists('RubyGem/README.md')


def test_a_project_at_the_root_has_one_readme(project: Project) -> None:
    project.write({
        'package.json':
            '{"name":"app","scripts":{"dev":"vite","test":"vitest"}}',
        'pnpm-lock.yaml': '', '.node-version': '26.1.0\n'})
    project.update()

    assert '## 1. Environment\n\n- Node.js 26.1.0\n' in project.read()
    assert '$ pnpm run dev' in project.read()
    assert 'npm install app' not in project.read()


def test_a_removed_badge_is_reported(
        project: Project, capsys: pytest.CaptureFixture[str]) -> None:
    project.write({'README.md': (
        '[![Actions Status: Gone](https://github.com/me/neat-tool/workflows/'
        'Gone/badge.svg)](https://example.invalid)\n')})
    project.update()

    assert ('Note: README.md: removed the badge of `Gone`, which no longer '
            'exists') in capsys.readouterr().out
