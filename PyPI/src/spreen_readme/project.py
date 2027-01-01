from dataclasses import dataclass

from .ecosystem.base import Ecosystem
from .ecosystem.node import Node
from .ecosystem.python import Python
from .ecosystem.ruby import Ruby
from .repository import Repository

ECOSYSTEMS: tuple[type[Ecosystem], ...] = (Ruby, Python, Node)


@dataclass(frozen=True, kw_only=True)
class Project:
    """A directory that holds the manifest of at least one language."""

    directory: str
    ecosystems: list[Ecosystem]

    @classmethod
    def all(cls, repository: Repository) -> list['Project']:
        found: dict[str, list[Ecosystem]] = {}
        for ecosystem in ECOSYSTEMS:
            for directory in repository.directories_with(ecosystem.MANIFEST):
                found.setdefault(directory, []).append(
                    ecosystem(repository=repository, directory=directory))
        return [cls(directory=directory, ecosystems=found[directory])
                for directory in sorted(found)]

    @property
    def is_root(self) -> bool:
        return self.directory == '.'

    @property
    def packages(self) -> list[Ecosystem]:
        return [ecosystem for ecosystem in self.ecosystems
                if ecosystem.package()]

    @property
    def description(self) -> str:
        return next(filter(None, (ecosystem.description()
                                  for ecosystem in self.ecosystems)), '')

    @property
    def languages(self) -> str:
        return ' and '.join(ecosystem.language
                            for ecosystem in self.ecosystems)
