import re

from .document import Document
from .placeholder import placeholder

VARIABLE = re.compile(r'(?<!\$)\{\{\s*([\w-]+)\s*\}\}', re.ASCII)

ROOT = """\
{{badges}}

# {{name}}

{{description}}

{{packages}}

## 1. Quickstart

{{quickstart}}

## 2. What Each Command Does

{{commands}}

## 3. GitHub Actions

{{action}}

## 4. Development

{{development}}
"""

DIRECTORY = """\
## 1. Environment

{{environment}}

## 2. Installation

{{installation}}

## 3. Execution

{{execution}}

## 4. Unit Test

{{test}}

## 5. Static Code Analysis

{{lint}}

## 6. Type Checks

{{types}}

## 7. Build

{{build}}
"""

# For a repository whose project is at the root.
ROOT_PROJECT = """\
{{badges}}

# {{name}}

{{description}}

{{packages}}

""" + DIRECTORY + """
## 8. GitHub Actions

{{action}}

## 9. Development

{{development}}
"""


class Template:
    """A README with `{{variables}}`. Unknown variables become placeholders,
    and a section that turns out empty is left out."""

    def __init__(self, text: str) -> None:
        self._text = text

    def render(self, values: dict[str, str]) -> Document:
        document = Document(self._text)
        numbered = document.numbered
        document.preamble = self._fill(document.preamble, values)
        kept = []
        for section in document.sections:
            section.heading = self._fill(section.heading, values)
            filled = self._fill(section.body, values)
            if filled.strip() or not VARIABLE.search(section.body):
                section.body = filled
                kept.append(section)
        document.sections = kept
        document.renumber(numbered)
        if kept:
            kept[-1].body = f'{kept[-1].body.rstrip()}\n'
        return document

    @staticmethod
    def _fill(text: str, values: dict[str, str]) -> str:
        if not VARIABLE.search(text):
            return text

        def value(match: re.Match[str]) -> str:
            return values.get(match[1], placeholder(f'{match[1]}.')) \
                .rstrip()

        filled = re.sub(r'\n{3,}', '\n\n', VARIABLE.sub(value, text))
        return filled if text.startswith('\n') else filled.lstrip('\n')
