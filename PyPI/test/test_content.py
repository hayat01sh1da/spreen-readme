from conftest import GEM
from conftest import Project as Work

from spreen_readme.content import Content
from spreen_readme.project import Project
from spreen_readme.repository import Repository


def test_the_packages_give_the_values(project: Work) -> None:
    project.write(GEM)
    repository = Repository(str(project.root))
    values = Content(
        repository=repository, projects=Project.all(repository)).root()

    assert values['name'] == 'neat-tool'
    assert values['description'] == 'Tidies things up.'
    assert values['packages'] == (
        '|Package |Command |\n|:-|:-|\n|RubyGems gem `neat-tool` |`neat` |\n')
    assert values['commands'] == \
        '### 0-1. `neat`\n\n_TODO: describe what `neat` does._\n'


def test_parts_that_do_not_apply_are_empty(project: Work) -> None:
    values = Content(
        repository=Repository(str(project.root)), projects=[]).root()

    assert values['description'] == \
        '_TODO: describe what this repository does._'
    assert [values[name] for name in ('packages', 'commands', 'action')] == \
        ['', '', '']


def test_a_directory_has_the_commands_of_its_language(project: Work) -> None:
    project.write(GEM)
    repository = Repository(str(project.root))
    projects = Project.all(repository)
    values = Content(
        repository=repository, projects=projects).directory(projects[0])

    assert values['environment'] == '- Ruby 4.1.0\n- Bundler 4.1.4\n'
    assert values['test'] == '```command\n$ bundle exec rake\n```\n'
