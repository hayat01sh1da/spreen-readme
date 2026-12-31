import re
from pathlib import Path

import pytest
from conftest import Project

TEMPLATE = """\
# {{name}}

## 1. Setup

{{installation}}

## 2. Action

{{action}}

## 3. Contact

Ask {{contact}} and keep ${{ secrets.TOKEN }}.
"""


@pytest.fixture
def template(project: Project, tmp_path: Path) -> str:
    project.write({'requirements.txt': 'pytest\n'})
    path = tmp_path / 'template.md'
    path.write_text(TEMPLATE)
    return str(path)


def test_variables_are_filled_and_empty_sections_left_out(
        project: Project, template: str) -> None:
    project.update('--template', template)

    assert project.read() == (
        '# neat-tool\n\n## 1. Setup\n\n```command\n'
        '$ pip install -r requirements.txt\n```\n\n## 2. Contact\n\n'
        'Ask _TODO: contact._ and keep ${{ secrets.TOKEN }}.\n')


def test_missing_sections_are_added_and_links_follow(
        project: Project, template: str) -> None:
    project.write({'README.md': (
        '# Mine\n\nSee [usage](#1-usage) and [b](#1-1-b).\n\n## 1. Usage\n\n'
        '### 1-1. B\n\nText\n\n## 2. Contact\n\nMe\n')})
    project.update('--template', template)

    assert re.findall(r'^##.*', project.read(), re.MULTILINE) == [
        '## 1. Setup', '## 2. Usage', '### 2-1. B', '## 3. Contact']
    assert 'See [usage](#2-usage) and [b](#2-1-b).' in project.read()
    assert '## 3. Contact\n\nMe\n' in project.read()


def test_the_action_section_lists_the_inputs(
        project: Project, template: str) -> None:
    project.write({'action.yml': (
        'name: Neat\ninputs:\n  mode:\n    description: >-\n      How to\n'
        '      tidy | clean\n    required: true\n  depth:\n'
        "    description: 'Levels'\n    default: '2'\nruns:\n")})
    project.update('--template', template)

    assert ('- uses: me/neat-tool@v1\n  with:\n    mode: # required\n'
            in project.read())
    assert ('|`mode` |- |How to tidy &#124; clean |\n|`depth` |`2` |Levels |\n'
            in project.read())


def test_a_missing_template_is_an_error(
        project: Project, capsys: pytest.CaptureFixture[str]) -> None:
    assert project.update('--template', 'nowhere.md') == 1
    assert capsys.readouterr().err == \
        'Template `nowhere.md` does not exist\n'
