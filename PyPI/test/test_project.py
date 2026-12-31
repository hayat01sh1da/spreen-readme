from conftest import GEM
from conftest import Project as Work

from spreen_readme.project import Project
from spreen_readme.repository import Repository


def test_every_directory_with_a_manifest_is_a_project(project: Work) -> None:
    project.write(GEM)
    project.write({'package.json': '{}',
                   'RubyGem/requirements.txt': 'pytest\n'})
    root, gem = Project.all(Repository(str(project.root)))

    assert (root.is_root, root.languages) == (True, 'Node.js')
    assert (gem.directory, gem.languages) == ('RubyGem', 'Ruby and Python')
    assert gem.description == 'Tidies things up.'
    assert [package.package() for package in gem.packages] == ['neat-tool']
