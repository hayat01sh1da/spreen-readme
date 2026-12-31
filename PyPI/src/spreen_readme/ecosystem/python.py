import re
from functools import cached_property

from .base import Ecosystem


class Python(Ecosystem):
    """Python libraries and other Python projects."""

    MANIFEST = re.compile(
        r'\A(?:pyproject\.toml|requirements\.txt|setup\.py)\Z')
    language = 'Python'
    kind = 'PyPI library'

    def environment(self) -> list[str]:
        python = self._pinned('.python-version') \
            or self._field('requires-python')
        return [self._version_line('Python', python)]

    def package(self) -> str:
        return self._field('name')

    def description(self) -> str:
        return self._field('description')

    def commands(self) -> list[str]:
        return re.findall(r'''^["']?([\w.-]+)["']?\s*=''',
                          self._table('project.scripts'),
                          re.MULTILINE | re.ASCII)

    def install(self) -> list[str]:
        if not self.package():
            return []
        return [f'{self._installer()} install {self.package()}']

    def setup(self) -> list[str]:
        source = '-r requirements.txt' if self._has('requirements.txt') \
            else '-e .'
        return [f'pip install {source}']

    def run(self) -> list[str]:
        return ['python manage.py runserver'] if self._has('manage.py') \
            else super().run()

    def test(self) -> list[str]:
        if self._has_library('pytest') or re.search(
                r'^\[tool\.pytest', self._project, re.MULTILINE):
            return ['pytest']
        return ['python manage.py test'] if self._has('manage.py') else []

    def lint(self) -> list[str]:
        return self._tools({'flake8': 'flake8 .', 'ruff': 'ruff check .'})

    def types(self) -> list[str]:
        return self._tools({'mypy': 'mypy .', 'pyright': 'pyright'})

    def build(self) -> list[str]:
        if not self.package():
            return []
        return ['python -m build',
                f'{self._installer()} install ./dist/{self._wheel()}-'
                f'{self._version()}-py3-none-any.whl']

    def artifacts(self) -> list[tuple[re.Pattern[str], str]]:
        version = self._version()
        if not self.package() or version == 'X.Y.Z':
            return []
        pattern = (rf'(?<![\w-]){re.escape(self._wheel())}'
                   r'-\d+(?:\.\w+)+-py3-none-any\.whl\b')
        return [(re.compile(pattern, re.ASCII),
                 f'{self._wheel()}-{version}-py3-none-any.whl')]

    @cached_property
    def _project(self) -> str:
        return self._read('pyproject.toml')

    def _table(self, name: str) -> str:
        """The lines of one TOML table. tomllib needs Python 3.11."""
        match = re.search(
            rf'^\[{re.escape(name)}\][^\n]*\n(.*?)(?=^\[|\Z)',
            self._project, re.MULTILINE | re.DOTALL)
        return match[1] if match else ''

    def _field(self, name: str) -> str:
        match = re.search(rf'''^{name}\s*=\s*(["'])(.*?)\1''',
                          self._table('project'), re.MULTILINE)
        return match[2] if match else ''

    def _version(self) -> str:
        return self._field('version') or 'X.Y.Z'

    def _wheel(self) -> str:
        return re.sub(r'[-_.]+', '_', self.package()).lower()

    def _installer(self) -> str:
        return 'pipx' if self.commands() else 'pip'

    def _tools(self, commands: dict[str, str]) -> list[str]:
        return [command for name, command in commands.items()
                if self._has_library(name)]

    def _has_library(self, name: str) -> bool:
        pattern = rf'(?<![\w-]){re.escape(name)}(?![\w-])'
        return re.search(rf'^{pattern}', self._read('requirements.txt'),
                         re.MULTILINE | re.ASCII) is not None \
            or re.search(rf'''^\s*(?:[\w-]+\s*=\s*\[.*)?["']{pattern}''',
                         self._project, re.MULTILINE | re.ASCII) is not None
