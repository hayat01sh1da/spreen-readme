import re

from .document import Document, Section, key
from .ecosystem.base import Ecosystem
from .placeholder import only_placeholders, placeholder, placeholders

VERSION_LINE = re.compile(
    r'^(- (Ruby|Bundler|Python|Node)(?:\.js)? v?)(\d[\w.-]*)$',
    re.MULTILINE | re.ASCII)


class Merger:
    """Brings an existing README up to date. What people wrote stays: only
    placeholders, pinned versions and artifact names are replaced. Sections
    are added when a template asks for them, because that renumbers the
    headings other files may link to."""

    def __init__(self, *, rendered: Document, values: dict[str, str],
                 ecosystems: list[Ecosystem], add: bool) -> None:
        self._rendered = rendered
        self._values = values
        self._ecosystems = ecosystems
        self._add = add

    def merge(self, text: str) -> str:
        if not text.strip():
            return str(self._rendered)
        document = Document(text)
        self._replace_placeholders(document)
        if self._add:
            self._add_sections(document)
        self._refresh_versions(document)
        return self._refresh_artifacts(str(document))

    def _replace_placeholders(self, document: Document) -> None:
        description = self._values['description']
        if not placeholders(description):
            document.preamble = document.preamble.replace(
                placeholder('describe what this repository does.'),
                description, 1)
        for section in self._rendered.sections:
            current = document.find(section.heading)
            if current and only_placeholders(current.body) \
                    and not only_placeholders(section.body):
                current.body = self._spaced(
                    section.body, current is document.sections[-1])

    def _add_sections(self, document: Document) -> None:
        position = 0
        numbered: bool | None = None
        for section in self._rendered.sections:
            found = document.find(section.heading)
            if found:
                index = next(i for i, each in enumerate(document.sections)
                             if each is found)
                position = max(position, index + 1)
                continue
            if numbered is None:
                numbered = document.numbered if document.sections \
                    else self._rendered.numbered
            self._insert(document, position, section)
            position += 1
        if numbered is not None:
            document.renumber(numbered)

    def _insert(self, document: Document, position: int,
                section: Section) -> None:
        last = position == len(document.sections)
        if last and document.sections:
            document.sections[-1].body = self._spaced(
                document.sections[-1].body, False)
        elif last:
            document.preamble = self._spaced(document.preamble, False)
        document.sections.insert(position, Section(
            heading=section.heading, body=self._spaced(section.body, last)))

    @staticmethod
    def _spaced(body: str, last: bool) -> str:
        return body.rstrip() + ('\n' if last else '\n\n')

    def _refresh_versions(self, document: Document) -> None:
        current = {match[2]: match[3] for match in VERSION_LINE.finditer(
            self._values.get('environment', ''))}
        for section in document.sections:
            if 'environment' in key(section.heading):
                section.body = VERSION_LINE.sub(
                    lambda match: match[1] + current.get(match[2], match[3]),
                    section.body)

    def _refresh_artifacts(self, text: str) -> str:
        for ecosystem in self._ecosystems:
            for pattern, name in ecosystem.artifacts():
                text = pattern.sub(name, text)
        return text
