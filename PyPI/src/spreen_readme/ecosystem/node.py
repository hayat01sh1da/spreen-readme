import json
import re
from functools import cached_property
from typing import Any

from .base import Ecosystem


class Node(Ecosystem):
    """npm packages and other Node.js projects, front-end frameworks
    included."""

    MANIFEST = re.compile(r'\Apackage\.json\Z')
    language = 'Node.js'
    kind = 'npm package'

    def environment(self) -> list[str]:
        node = self._pinned('.node-version', '.nvmrc') \
            or self._text(self._table('engines').get('node'))
        manager = re.match(r'(\w+)@(\d[\w.]*)',
                           self._text(self._manifest.get('packageManager')),
                           re.ASCII)
        lines = [self._version_line('Node.js', node)]
        return lines + ([f'- {manager[1]} {manager[2]}'] if manager else [])

    def package(self) -> str:
        shipped = {'bin', 'exports', 'files', 'publishConfig'}.intersection(
            self._manifest)
        return self._text(self._manifest.get('name')) \
            if shipped and not self._manifest.get('private') else ''

    def description(self) -> str:
        return self._text(self._manifest.get('description'))

    def commands(self) -> list[str]:
        if not self.package():
            return []
        listed = self._manifest.get('bin')
        if isinstance(listed, dict):
            return list(listed)
        return [self.package().split('/')[-1]] \
            if isinstance(listed, str) else []

    def install(self) -> list[str]:
        return [f'npm install {self.package()}'] if self.package() else []

    def setup(self) -> list[str]:
        return [f'{self._manager()} install']

    def run(self) -> list[str]:
        return self._script('dev', 'start', 'serve') or super().run()

    def test(self) -> list[str]:
        return self._script('test')

    def lint(self) -> list[str]:
        return self._script('lint')

    def types(self) -> list[str]:
        return self._script('typecheck', 'type-check', 'check-types')

    def build(self) -> list[str]:
        return self._script('build')

    @cached_property
    def _manifest(self) -> dict[str, Any]:
        try:
            parsed = json.loads(self._read('package.json'))
        except ValueError:
            return {}
        return parsed if isinstance(parsed, dict) else {}

    def _table(self, name: str) -> dict[str, Any]:
        value = self._manifest.get(name)
        return value if isinstance(value, dict) else {}

    @staticmethod
    def _text(value: Any) -> str:
        return value if isinstance(value, str) else ''

    def _manager(self) -> str:
        if self._has('pnpm-lock.yaml'):
            return 'pnpm'
        return 'yarn' if self._has('yarn.lock') else 'npm'

    def _script(self, *names: str) -> list[str]:
        scripts = self._table('scripts')
        name = next((name for name in names if name in scripts), None)
        return [f'{self._manager()} run {name}'] if name else []
