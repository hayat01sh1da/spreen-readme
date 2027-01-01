from conftest import Project

from spreen_readme.ecosystem.node import Node
from spreen_readme.repository import Repository


def test_the_scripts_become_commands(project: Project) -> None:
    project.write({
        'package.json':
            '{"name":"app","scripts":{"dev":"vite","test":"vitest"}}',
        'pnpm-lock.yaml': '', '.node-version': '26.1.0\n'})
    node = Node(repository=Repository(str(project.root)), directory='.')

    assert node.environment() == ['- Node.js 26.1.0']
    assert node.run() == ['pnpm run dev']
    assert node.package() == ''


def test_a_project_with_a_command_is_a_package(project: Project) -> None:
    project.write({'package.json': '{"name":"neat","bin":{"neat":"cli.js"}}'})
    node = Node(repository=Repository(str(project.root)), directory='.')

    assert (node.package(), node.commands()) == ('neat', ['neat'])
