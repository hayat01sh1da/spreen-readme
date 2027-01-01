"""The repository the READMEs describe."""

import os
import re
import subprocess
from functools import cached_property
from pathlib import Path

from .error import SpreenReadmeError

SKIPPED = frozenset({'node_modules', 'vendor', 'test', 'tests', 'spec',
                     'fixtures', 'examples', 'docs'})


class Repository:
    def __init__(self, path: str = '.') -> None:
        self.root = Path(path)
        self.root = Path(self._git('rev-parse', '--show-toplevel').strip())

    @cached_property
    def files(self) -> list[str]:
        """Tracked files plus the ones not committed yet; .gitignore is
        honoured."""
        listed = self._git('ls-files', '-z', '--cached', '--others',
                           '--exclude-standard').split('\0')
        return sorted(path for path in set(listed)
                      if path and (self.root / path).is_file())

    def has(self, path: str) -> bool:
        return path in self.files

    def read(self, path: str) -> str:
        """The text of a file with `\\n` line endings, empty when it is
        missing."""
        return self.raw(path).replace('\r\n', '\n') if self.has(path) else ''

    def raw(self, path: str) -> str:
        return (self.root / path).read_bytes().decode(
            'utf-8', errors='replace')

    def write(self, *, path: str, content: str) -> None:
        (self.root / path).write_bytes(content.encode())

    @cached_property
    def slug(self) -> str:
        """`owner/name` on GitHub, empty when the remote is somewhere
        else."""
        from_ci = os.environ.get('GITHUB_REPOSITORY', '')
        if from_ci:
            return from_ci
        try:
            url = self._git('remote', 'get-url', 'origin').strip()
        except SpreenReadmeError:
            return ''
        match = re.search(
            r'github[^/:]*[:/]([^/:]+/[^/]+?)(?:\.git)?/?\Z', url)
        return match[1] if match else ''

    @property
    def name(self) -> str:
        return self.slug.split('/')[-1] if self.slug else self.root.name

    @property
    def tag(self) -> str:
        """The newest release tag, empty when there is none."""
        try:
            return self._git('describe', '--tags', '--abbrev=0').strip()
        except SpreenReadmeError:
            return ''

    def directories_with(self, pattern: re.Pattern[str]) -> list[str]:
        """The directories that hold a file with one of these names, `.` for
        the root."""
        found = dict.fromkeys(
            os.path.dirname(path) or '.' for path in self.files
            if pattern.search(os.path.basename(path)))
        return [path for path in found if path == '.' or not any(
            part.startswith('.') or part in SKIPPED
            for part in path.split('/'))]

    def _git(self, *arguments: str) -> str:
        try:
            result = subprocess.run(
                ['git', '-C', str(self.root), *arguments],
                capture_output=True)
        except OSError:
            raise SpreenReadmeError('git is not installed') from None
        if result.returncode != 0:
            raise SpreenReadmeError(
                result.stderr.decode('utf-8', errors='replace').strip())
        return result.stdout.decode('utf-8', errors='replace')
