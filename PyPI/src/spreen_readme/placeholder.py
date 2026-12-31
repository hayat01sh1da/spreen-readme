"""Stands in for what the repository does not say about itself."""

import re

START = '_TODO: '
STOP = re.compile(r'_(?=\s|\Z)')


def placeholder(what: str) -> str:
    return f'{START}{what}_'


def placeholders(text: str) -> list[str]:
    return _split(text)[1]


def only_placeholders(text: str) -> bool:
    """Whether the text holds nothing but placeholders."""
    return not _split(text)[0].strip()


def _split(text: str) -> tuple[str, list[str]]:
    """The text around the placeholders, and the placeholders. A placeholder
    ends on the line it starts on."""
    rest: list[str] = []
    found: list[str] = []
    for line in re.findall(r'[^\n]*\n|[^\n]+', text):
        position = 0
        while (start := line.find(START, position)) >= 0 and (
                stop := STOP.search(line, start + len(START))):
            rest.append(line[position:start])
            found.append(line[start:stop.end()])
            position = stop.end()
        rest.append(line[position:])
    return ''.join(rest), found
