from conftest import Project

from spreen_readme.action import Action
from spreen_readme.repository import Repository


def test_the_inputs_become_a_table(project: Project) -> None:
    project.write({'action.yml': (
        'name: Neat\ninputs:\n  mode:\n    description: >-\n'
        '      Do `a|b`\n      or c \\| d\n    required: true\n'
        "  depth:\n    description: 'Levels'\n    default: 'x|y'\nruns:\n")})

    assert Action(Repository(str(project.root))).section() == (
        '```yaml\n- uses: me/neat-tool@v1\n  with:\n    mode: # required\n'
        '```\n\n|Input |Default |Description |\n|:-|:-|:-|\n'
        '|`mode` |- |Do <code>a&#124;b</code> or c &#124; d |\n'
        '|`depth` |<code>x&#124;y</code> |Levels |\n')


def test_a_repository_without_an_action_has_no_section(
        project: Project) -> None:
    assert Action(Repository(str(project.root))).section() == ''
