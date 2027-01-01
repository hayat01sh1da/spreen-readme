from conftest import GEM, Project

from spreen_readme.document import Document
from spreen_readme.ecosystem.ruby import Ruby
from spreen_readme.merger import Merger
from spreen_readme.repository import Repository

RENDERED = ('# neat\n\n## 1. Environment\n\n- Ruby 4.1.0\n\n'
            '## 2. Build\n\nBuild it.\n')


def merge(project: Project, text: str, add: bool) -> str:
    ruby = Ruby(repository=Repository(str(project.root)), directory='RubyGem')
    values = {'description': 'Neat.', 'environment': '- Ruby 4.1.0\n'}
    return Merger(rendered=Document(RENDERED), values=values,
                  ecosystems=[ruby], add=add).merge(text)


def test_only_facts_change(project: Project) -> None:
    project.write(GEM)
    text = ('# Mine\n\n## 1. Environment\n\n- Ruby 3.4.1\n- Docker 29\n\n'
            'See neat-tool-0.9.0.gem.\n')

    assert merge(project, text, False) == \
        text.replace('3.4.1', '4.1.0').replace('0.9.0', '1.2.0')


def test_a_placeholder_gives_way_to_the_answer(project: Project) -> None:
    assert merge(project, '## Build\n\n_TODO: say how._\n', False) == \
        '## Build\n\nBuild it.\n'


def test_missing_sections_are_added_on_request(project: Project) -> None:
    assert merge(project, '# Mine\n\n## 1. Build\n\nMine.\n', True) == (
        '# Mine\n\n## 1. Environment\n\n- Ruby 4.1.0\n\n'
        '## 2. Build\n\nMine.\n')
