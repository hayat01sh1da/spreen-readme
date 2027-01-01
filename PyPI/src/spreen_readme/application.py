"""Creates and updates the README at the root of a repository and the ones of
its language and framework directories."""

import re
from pathlib import Path

from .badges import Badges
from .content import Content
from .ecosystem.base import Ecosystem
from .error import SpreenReadmeError
from .merger import Merger
from .placeholder import placeholders
from .project import Project
from .repository import Repository
from .template import DIRECTORY, ROOT, ROOT_PROJECT, Template

README = re.compile(r'\Areadme(?:\.\w+)?\Z', re.I | re.ASCII)


class Application:
    """Template paths are relative to the current directory."""

    @classmethod
    def run(cls, *, path: str = '.', template: str | None = None,
            directory_template: str | None = None, root_only: bool = False,
            check: bool = False) -> 'Application':
        application = cls(path=path, template=template,
                          directory_template=directory_template,
                          root_only=root_only, check=check)
        application._run()
        return application

    def __init__(self, *, path: str = '.', template: str | None = None,
                 directory_template: str | None = None,
                 root_only: bool = False, check: bool = False) -> None:
        self._repository = Repository(path)
        self._template = self._load(template)
        self._directory_template = self._load(directory_template)
        self._root_only = root_only
        self._check = check
        self._projects = Project.all(self._repository)
        self.created: list[str] = []
        self.updated: list[str] = []
        self.notices: list[str] = []
        self.placeholders: dict[str, int] = {}

    @property
    def changed(self) -> bool:
        return bool(self.created or self.updated)

    # private

    def _run(self) -> None:
        content = Content(repository=self._repository, projects=self._projects)
        at_root = any(project.is_root for project in self._projects)
        self._process('.', self._template,
                      ROOT_PROJECT if at_root else ROOT, content.root(),
                      [ecosystem for project in self._projects
                       for ecosystem in project.ecosystems])
        if self._root_only:
            return
        todo = [project for project in self._projects if not project.is_root
                and not self._covered(project.directory)]
        for project in todo:
            self._process(project.directory, self._directory_template,
                          DIRECTORY, content.directory(project),
                          project.ecosystems)

    def _covered(self, directory: str) -> bool:
        """A directory without a README is left alone when the README of a
        directory above it, other than the root, already speaks for it."""
        parts = directory.split('/')
        if self._repository.has(self._readme_in(directory)):
            return False
        return any(
            self._repository.has(self._readme_in('/'.join(parts[:depth])))
            for depth in range(1, len(parts)))

    @staticmethod
    def _load(path: str | None) -> str | None:
        if path is None:
            return None
        if not Path(path).is_file():
            raise SpreenReadmeError(f'Template `{path}` does not exist')
        return Path(path).read_bytes().decode(
            'utf-8', errors='replace').replace('\r\n', '\n')

    def _process(self, directory: str, template: str | None, default: str,
                 values: dict[str, str],
                 ecosystems: list[Ecosystem]) -> None:
        path = self._readme_in(directory)
        if not path.lower().endswith('.md'):
            self.notices.append(f'{path} is not Markdown and stays as it is')
            return
        rendered = Template(template or default).render(values)
        current = self._repository.read(path)
        merger = Merger(rendered=rendered, values=values,
                        ecosystems=ecosystems, add=template is not None)
        self._save(path, current, self._badges(path, merger.merge(current)))

    def _readme_in(self, directory: str) -> str:
        prefix = '' if directory == '.' else f'{directory}/'
        found = [file for file in self._repository.files
                 if file.startswith(prefix)
                 and README.match(file.removeprefix(prefix))]
        markdown = [file for file in found if file.lower().endswith('.md')]
        return next(iter(markdown + found), f'{prefix}README.md')

    def _badges(self, path: str, text: str) -> str:
        result, dead = Badges(self._repository).refresh(text)
        self.notices += [f'{path}: removed the badge of `{name}`, which no '
                         'longer exists' for name in dead]
        return result

    def _save(self, path: str, current: str, result: str) -> None:
        """Files that use Windows line endings keep them."""
        count = len(placeholders(result))
        if count:
            self.placeholders[path] = count
        if result == current:
            return
        exists = self._repository.has(path)
        if exists and self._repository.raw(path).split('\n')[0] \
                .endswith('\r'):
            result = result.replace('\n', '\r\n')
        (self.updated if exists else self.created).append(path)
        if not self._check:
            self._repository.write(path=path, content=result)
