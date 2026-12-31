import re

from conftest import Project

from spreen_readme.repository import Repository


def test_the_remote_names_the_repository(project: Project) -> None:
    repository = Repository(str(project.root))

    assert (repository.slug, repository.name, repository.tag) == \
        ('me/neat-tool', 'neat-tool', '')


def test_ignored_files_are_left_out(project: Project) -> None:
    project.write({'.gitignore': '*.log\n', 'a.log': '',
                   'b.txt': '1\r\n2\r\n'})
    repository = Repository(str(project.root))

    assert repository.files == ['.gitignore', 'b.txt']
    assert repository.read('b.txt') == '1\n2\n'
    assert repository.read('a.log') == ''


def test_directories_of_dependencies_and_tests_are_skipped(
        project: Project) -> None:
    project.write({'Gemfile': '', 'one/Gemfile': '',
                   'vendor/two/Gemfile': '', '.three/Gemfile': ''})
    repository = Repository(str(project.root))

    assert sorted(repository.directories_with(re.compile(r'\AGemfile\Z'))) \
        == ['.', 'one']
