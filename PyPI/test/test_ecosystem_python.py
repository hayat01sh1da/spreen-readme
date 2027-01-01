from conftest import Project

from spreen_readme.ecosystem.python import Python
from spreen_readme.repository import Repository

PYPROJECT = """\
[project]
name = "neat-tool"
version = "1.2.0"
description = "Tidies things up."

[project.scripts]
neat = "neat_tool.cli:main"
"""


def test_the_project_file_describes_the_package(project: Project) -> None:
    project.write({'PyPI/pyproject.toml': PYPROJECT,
                   'PyPI/requirements.txt': 'pytest\n',
                   '.python-version': '3.14.2\n'})
    python = Python(repository=Repository(str(project.root)), directory='PyPI')

    assert python.package() == 'neat-tool'
    assert python.description() == 'Tidies things up.'
    assert python.commands() == ['neat']
    assert python.environment() == ['- Python 3.14.2']
    assert python.install() == ['pipx install neat-tool']


def test_requirements_alone_are_no_package(project: Project) -> None:
    project.write({'requirements.txt': 'pytest\n'})
    python = Python(repository=Repository(str(project.root)), directory='.')

    assert python.package() == ''
    assert python.setup() == ['pip install -r requirements.txt']


def test_django_brings_its_own_commands(project: Project) -> None:
    project.write({'requirements.txt': 'Django\n', 'manage.py': ''})
    python = Python(repository=Repository(str(project.root)), directory='.')

    assert python.run() == ['python manage.py runserver']
    assert python.test() == ['python manage.py test']


def test_django_with_pytest(project: Project) -> None:
    project.write({'requirements.txt': 'Django\npytest\n', 'manage.py': ''})
    python = Python(repository=Repository(str(project.root)), directory='.')

    assert python.run() == ['python manage.py runserver']
    assert python.test() == ['pytest']
