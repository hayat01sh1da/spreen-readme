import re
import urllib.parse
from functools import cached_property

from .repository import Repository

# Workflows GitHub runs without a file in the repository.
DYNAMIC = ('CodeQL', 'Dependabot Updates', 'Dependency Graph',
           'pages-build-deployment')


class Badges:
    """The status badges of the workflows."""

    def __init__(self, repository: Repository) -> None:
        self._repository = repository

    def lines(self) -> list[str]:
        """Release workflows run on tags only, so they get no badge of their
        own."""
        if not self._repository.slug:
            return []
        return self._sort([self._badge(name)
                           for name in self._workflows.values()
                           if not re.match(r'Release\b', name)])

    def refresh(self, text: str) -> tuple[str, list[str]]:
        """Drops the badges of workflows that are gone and adds the missing
        ones to a README that has badges."""
        present = {line: name for line in re.findall(r'[^\n]*\n|[^\n]+', text)
                   if (name := self._workflow_of(line)) is not None}
        dead = [line for line, name in present.items()
                if name not in self._workflows.values()
                and name not in DYNAMIC]
        missing = [line for line in self.lines()
                   if self._workflow_of(line) not in present.values()]
        if not present or not (dead or missing):
            return text, []
        kept = [line for line in present if line not in dead]
        return (self._replace(text, list(present),
                              self._sort(kept + missing)),
                [present[line] for line in dead])

    @cached_property
    def _workflows(self) -> dict[str, str]:
        """Workflow names by file name."""
        found = {}
        for path in self._repository.files:
            if not re.match(r'\.github/workflows/[^/]+\.ya?ml\Z', path):
                continue
            match = re.search(r'^name:(.*)$',
                              self._repository.read(path), re.MULTILINE)
            name = match[1].strip() if match else ''
            quoted = re.fullmatch(r'''(["'])(.*)\1''', name)
            if name:
                found[path.split('/')[-1]] = quoted[2] if quoted else name
        return found

    def _badge(self, name: str) -> str:
        url = f'https://github.com/{self._repository.slug}'
        encoded = urllib.parse.quote(name, safe='')
        return (f'[![Actions Status: {name}]({url}/workflows/{encoded}/'
                f'badge.svg)]({url}/actions?query=workflow%3A%22{encoded}'
                '%22)\n')

    def _workflow_of(self, line: str) -> str | None:
        """The name of the workflow a line shows, None when it is no badge of
        this repository."""
        if not self._repository.slug or not line.startswith('[!['):
            return None
        match = re.search(
            re.escape(self._repository.slug)
            + r'/(?:actions/)?workflows/([^/)]+)/badge\.svg', line, re.I)
        if match is None:
            return None
        name = urllib.parse.unquote(match[1])
        return self._workflows.get(name, name)

    @staticmethod
    def _sort(badges: list[str]) -> list[str]:
        def label(line: str) -> str:
            match = re.match(r'\[!\[(?:Actions Status: )?([^\]]*)', line)
            return match[1].lower() if match else ''
        return sorted(badges, key=label)

    @staticmethod
    def _replace(text: str, old: list[str], new: list[str]) -> str:
        """Puts the new badges where the first one was."""
        lines = []
        placed = False
        for line in re.findall(r'[^\n]*\n|[^\n]+', text):
            if line not in old:
                lines.append(line)
            elif not placed:
                placed = True
                lines += new
        return ''.join(lines)
