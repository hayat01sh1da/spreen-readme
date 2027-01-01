import re

from ..placeholder import placeholder
from ..repository import Repository


class Ecosystem:
    """What one language says about a directory. Everything is read from the
    files; nothing of the project is executed. The lists hold shell
    commands."""

    MANIFEST: re.Pattern[str]
    language: str
    kind: str

    def __init__(self, *, repository: Repository, directory: str) -> None:
        self._repository = repository
        self._directory = directory

    def environment(self) -> list[str]:
        """`- Python 3.15.3` lines."""
        return []

    def package(self) -> str:
        """The name of the package, empty when the directory holds none."""
        return ''

    def description(self) -> str:
        return ''

    def commands(self) -> list[str]:
        """The commands the package installs."""
        return []

    def install(self) -> list[str]:
        """How a user installs the package."""
        return []

    def setup(self) -> list[str]:
        """How a developer installs the dependencies."""
        return []

    def run(self) -> list[str]:
        return [f'{command} --help' for command in self.commands()]

    def test(self) -> list[str]:
        return []

    def lint(self) -> list[str]:
        return []

    def types(self) -> list[str]:
        return []

    def build(self) -> list[str]:
        return []

    def artifacts(self) -> list[tuple[re.Pattern[str], str]]:
        """File names that contain the version, as a pattern and what it
        becomes."""
        return []

    def _path(self, name: str) -> str:
        return name if self._directory == '.' else f'{self._directory}/{name}'

    def _has(self, name: str) -> bool:
        return self._repository.has(self._path(name))

    def _read(self, name: str) -> str:
        return self._repository.read(self._path(name))

    def _files(self, pattern: str) -> list[str]:
        """The files directly in the directory or below it."""
        prefix = '' if self._directory == '.' else f'{self._directory}/'
        names = [file.removeprefix(prefix) for file in self._repository.files
                 if file.startswith(prefix)]
        return [name for name in names if re.search(pattern, name)]

    def _pinned(self, *names: str) -> str:
        """The first line of a version file here or at the root."""
        for name in names:
            for text in (self._read(name), self._repository.read(name)):
                match = re.match(r'\s*v?(\d[\w.-]*)', text, re.ASCII)
                if match:
                    return match[1]
        return ''

    @staticmethod
    def _version_line(name: str, version: str) -> str:
        """`- Python 3.15.3`, or a placeholder."""
        return f'- {name} {version}' if version \
            else f'- {placeholder(f"state the {name} version.")}'
