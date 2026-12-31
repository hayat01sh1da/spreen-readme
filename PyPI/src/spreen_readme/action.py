import re

from .repository import Repository

PATHS = ('action.yml', 'action.yaml')


def _code(text: str) -> str:
    if not re.search('[|`]', text):
        return f'`{text}`'
    spelled = re.sub(r'[^\w\s]', lambda char: f'&#{ord(char[0])};', text,
                     flags=re.ASCII)
    return f'<code>{spelled}</code>'


def _cell(text: str) -> str:
    """Markdown for a table cell. A pipe that is already escaped counts as
    one."""
    return ''.join(
        _code(part[1:-1]) if part.startswith('`') and '|' in part
        and len(part) > 1 else part.replace('|', '&#124;')
        for part in re.split(r'(`[^`]*`)', text.replace('\\|', '|')))


class Action:
    """The inputs of the GitHub Action a repository publishes."""

    def __init__(self, repository: Repository) -> None:
        self._repository = repository
        self._text = next(filter(None, map(repository.read, PATHS)), '')

    def section(self) -> str:
        if not self._text or not self._repository.slug:
            return ''
        inputs = self._inputs()
        return '\n'.join(filter(None, [self._usage(inputs),
                                       self._table(inputs)]))

    def _usage(self, inputs: dict[str, dict[str, str]]) -> str:
        required = ''.join(f'    {name}: # required\n'
                           for name, fields in inputs.items()
                           if fields.get('required') == 'true')
        options = f'  with:\n{required}' if required else ''
        return (f'```yaml\n- uses: {self._repository.slug}@'
                f'{self._repository.tag or "v1"}\n{options}```\n')

    @staticmethod
    def _table(inputs: dict[str, dict[str, str]]) -> str:
        if not inputs:
            return ''
        rows = []
        for name, fields in inputs.items():
            default = fields.get('default')
            shown = _code(default) if default else '-'
            rows.append(f'|`{name}` |{shown} '
                        f'|{_cell(fields.get("description", ""))} |\n')
        return ('|Input |Default |Description |\n|:-|:-|:-|\n'
                + ''.join(rows))

    def _inputs(self) -> dict[str, dict[str, str]]:
        """The part of YAML that action metadata uses: two nested levels of
        plain, quoted and folded values."""
        block = re.search(r'^inputs:[^\n]*\n(.*?)(?=^\S|\Z)', self._text,
                          re.MULTILINE | re.DOTALL)
        found: dict[str, dict[str, str]] = {}
        name = field = ''
        for line in (block[1] if block else '').split('\n'):
            if match := re.match(r' {2}([\w-]+):', line, re.ASCII):
                name = match[1]
                found[name] = {}
            elif match := re.match(r' {4}([\w-]+):\s*(.*)\Z', line,
                                   re.ASCII):
                field = match[1]
                found.setdefault(name, {})[field] = self._scalar(match[2])
            elif match := re.match(r' {6,}(\S.*)\Z', line):
                fields = found.setdefault(name, {})
                fields[field] = f'{fields.get(field, "")} {match[1]}'.strip()
        return found

    @staticmethod
    def _scalar(value: str) -> str:
        if re.fullmatch(r'[>|][+-]?', value):
            return ''
        quoted = re.fullmatch(r'''(["'])(.*)\1''', value)
        return quoted[2] if quoted else value
