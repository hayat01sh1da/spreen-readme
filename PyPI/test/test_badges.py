from conftest import Project

from spreen_readme.badges import Badges
from spreen_readme.repository import Repository


def badge(name: str) -> str:
    url = 'https://github.com/me/neat-tool'
    return (f'[![Actions Status: {name}]({url}/workflows/{name}/badge.svg)]'
            f'({url}/actions?query=workflow%3A%22{name}%22)\n')


def refresh(project: Project) -> tuple[str, list[str]]:
    return Badges(Repository(str(project.root))).refresh(project.read())


def test_dead_badges_go_and_missing_ones_come(project: Project) -> None:
    project.write({
        '.github/workflows/lint.yml': 'name: Lint\n',
        '.github/workflows/ci.yml': "name: 'CI'\n",
        'README.md':
            f'{badge("CodeQL")}{badge("Gone")}{badge("Lint")}\n# Mine\n'})

    assert refresh(project) == (
        f'{badge("CI")}{badge("CodeQL")}{badge("Lint")}\n# Mine\n', ['Gone'])


def test_a_readme_without_badges_stays_without(project: Project) -> None:
    project.write({'.github/workflows/ci.yml': 'name: CI\n',
                   'README.md': '# Mine\n'})

    assert refresh(project) == ('# Mine\n', [])


def test_badges_that_name_the_file_are_recognised(project: Project) -> None:
    line = ('[![CI](https://github.com/me/neat-tool/actions/workflows/ci.yml/'
            'badge.svg)](https://example.invalid)\n')
    project.write({'.github/workflows/ci.yml': 'name: CI\n',
                   'README.md': line})

    assert refresh(project) == (line, [])


def test_release_workflows_get_no_badge(project: Project) -> None:
    project.write({'.github/workflows/a.yml': 'name: "CI"\n',
                   '.github/workflows/b.yml': 'name: Release - Gem\n'})

    assert Badges(Repository(str(project.root))).lines() == [badge('CI')]
