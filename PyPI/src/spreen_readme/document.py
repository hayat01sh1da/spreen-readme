import re
from dataclasses import dataclass

NUMBER = re.compile(r'\A(##+\s+)\d+\.\s+')

# Headings that serve the same purpose, so that a section is not added to a
# README that has it under another name.
ALIASES = {
    'quickstart': ['quick start', 'getting started', 'installation',
                   'install', 'usage', 'execution'],
    'what each command does': ['command', 'usage', 'execution', 'quickstart'],
    'github actions': ['github action', 'usage'],
    'development': ['contributing', 'readmes'],
    'environment': ['common environment', 'requirements', 'prerequisites'],
    'installation': ['install', 'setup', 'quickstart', 'quick start',
                     'getting started'],
    'execution': ['usage', 'run', 'quickstart', 'quick start',
                  'getting started'],
    'unit test': ['test'],
    'static code analysis': ['lint'],
    'type checks': ['type check'],
    'build': ['packaging'],
}


@dataclass(kw_only=True)
class Section:
    heading: str
    body: str


def key(heading: str) -> str:
    """A heading without its number, in lower case."""
    return re.sub(r'\A##+\s+', '', NUMBER.sub(r'\1', heading)).strip().lower()


class Document:
    """A README split at its `##` headings."""

    def __init__(self, text: str) -> None:
        self.preamble = ''
        self.sections: list[Section] = []
        comment = fence = False
        for line in re.findall(r'[^\n]*\n|[^\n]+', text):
            if not comment and re.match(r'\s*(?:```|~~~)', line):
                fence = not fence
            if not comment and not fence and re.match(r'##\s', line):
                self.sections.append(Section(heading=line, body=''))
            elif self.sections:
                self.sections[-1].body += line
            else:
                self.preamble += line
            if not fence:
                opening, closing = line.rfind('<!--'), line.rfind('-->')
                if opening != closing:
                    comment = opening > closing

    def __str__(self) -> str:
        return self.preamble + ''.join(
            section.heading + section.body for section in self.sections)

    def find(self, heading: str) -> Section | None:
        """The section with this heading, or else one with the same
        purpose."""
        wanted = key(heading)
        for section in self.sections:
            if key(section.heading) == wanted:
                return section
        for name in [wanted, *ALIASES.get(wanted, [])]:
            for section in self.sections:
                if re.match(rf'{re.escape(name)}s?\b', key(section.heading)):
                    return section
        return None

    @property
    def numbered(self) -> bool:
        return any(NUMBER.match(section.heading) for section in self.sections)

    def renumber(self, numbered: bool) -> None:
        """Numbers the headings from 1, or takes the numbers away, and keeps
        the links to them intact."""
        moved: dict[str, str] = {}
        for index, section in enumerate(self.sections, 1):
            old = section.heading
            section.heading = NUMBER.sub(r'\1', old)
            if numbered:
                section.heading = re.sub(r'\A##\s+', f'## {index}. ',
                                         section.heading)
            moved[self._anchor(old)] = self._anchor(section.heading)

            def subheading(match: re.Match[str], index: int = index) -> str:
                number = f'{index}-{match[3]}'
                moved[f'{match[2]}-{match[3]}'] = number
                return f'{match[1]}{number}.' if numbered else match[1]

            section.body = re.sub(r'^(###+ )(\d+)-(\d+)\.', subheading,
                                  section.body, flags=re.MULTILINE)
        self._relink({old: new for old, new in moved.items() if old != new})

    def _relink(self, changed: dict[str, str]) -> None:
        def target(anchor: str) -> str:
            if anchor in changed:
                return changed[anchor]
            # A subheading is known by its number only; its title is kept.
            number = re.match(r'\d+-\d+(?=-)', anchor)
            if number and number[0] in changed:
                return changed[number[0]] + anchor[number.end():]
            return anchor

        def moved(match: re.Match[str]) -> str:
            return f'](#{target(match[1])})'

        if not changed:
            return
        link = re.compile(r'\]\(#([^()\s]+)\)')
        self.preamble = link.sub(moved, self.preamble)
        for section in self.sections:
            section.body = link.sub(moved, section.body)

    @staticmethod
    def _anchor(heading: str) -> str:
        """The id GitHub gives a heading."""
        text = re.sub(r'\A#+\s+', '', heading).strip().lower()
        return re.sub(r'[^\w\- ]', '', text).replace(' ', '-')
