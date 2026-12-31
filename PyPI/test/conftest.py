import os
import re
import shutil
import subprocess
from collections.abc import Iterator
from pathlib import Path

import pytest

from spreen_readme.cli import main

GEM = {
    'RubyGem/neat-tool.gemspec': """\
Gem::Specification.new do |spec|
  spec.name        = 'neat-tool'
  spec.version     = NeatTool::VERSION
  spec.summary     = 'Tidies things up.'
  spec.executables = ['neat']
end
""",
    'RubyGem/lib/neat_tool/version.rb':
        "module NeatTool\n  VERSION = '1.2.0'\nend\n",
    'RubyGem/Gemfile': "gem 'rubocop'\n",
    'RubyGem/Gemfile.lock': 'BUNDLED WITH\n  4.1.4\n',
    'RubyGem/Rakefile': 'Rake::TestTask.new\n',
    '.ruby-version': '4.1.0\n',
}


@pytest.fixture(autouse=True)
def __cleanup_caches__() -> Iterator[None]:
    yield
    cache_dir = re.compile(r'^(?:__pycache__|\.pytest_cache|\.mypy_cache)$')
    for root, dirs, _ in os.walk('.'):
        for name in list(dirs):
            if cache_dir.match(name):
                shutil.rmtree(os.path.join(root, name), ignore_errors=True)
                dirs.remove(name)


class Project:
    """A throwaway git repository."""

    def __init__(self, root: Path) -> None:
        self.root = root
        self.git('init', '--quiet')
        self.git('remote', 'add', 'origin', 'git@github.com:me/neat-tool.git')

    def git(self, *arguments: str) -> None:
        subprocess.run(['git', '-C', str(self.root), *arguments], check=True)

    def write(self, files: dict[str, str]) -> None:
        for path, content in files.items():
            (self.root / path).parent.mkdir(parents=True, exist_ok=True)
            (self.root / path).write_bytes(content.encode())

    def read(self, path: str = 'README.md') -> str:
        return (self.root / path).read_bytes().decode()

    def exists(self, path: str) -> bool:
        return (self.root / path).exists()

    def update(self, *argv: str) -> int:
        return main(['--path', str(self.root), *argv])


@pytest.fixture
def project(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Project:
    monkeypatch.delenv('GITHUB_REPOSITORY', raising=False)
    monkeypatch.delenv('GITHUB_OUTPUT', raising=False)
    (tmp_path / 'work').mkdir()
    return Project(tmp_path / 'work')
