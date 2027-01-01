from .action import Action
from .badges import Badges
from .ecosystem.base import Ecosystem
from .placeholder import placeholder
from .project import Project
from .repository import Repository


class Content:
    """The values of the template variables. An empty value means that the
    part does not apply; a missing one is a placeholder."""

    def __init__(self, *, repository: Repository,
                 projects: list[Project]) -> None:
        self._repository = repository
        self._projects = projects

    def root(self) -> dict[str, str]:
        values = self._common() | {
            'badges': ''.join(Badges(self._repository).lines()),
            'packages': self._packages(),
            'quickstart': self._quickstart(),
            'commands': self._commands(),
            'action': Action(self._repository).section(),
            'development': self._development(),
        }
        for project in self._projects:
            if project.is_root:
                values |= self._project(project)
        return values

    def directory(self, project: Project) -> dict[str, str]:
        return self._common() | self._project(project)

    def _common(self) -> dict[str, str]:
        repository = self._repository
        description = next(filter(None, (
            project.description for project in self._projects)), None)
        return {
            'name': repository.name,
            'repository': repository.slug or repository.name,
            'description': description or placeholder(
                'describe what this repository does.'),
        }

    def _project(self, project: Project) -> dict[str, str]:
        def gather(name: str, missing: str = '') -> str:
            return self._shell([
                line for ecosystem in project.ecosystems
                for line in getattr(ecosystem, name)()], missing)

        environment = [line for ecosystem in project.ecosystems
                       for line in ecosystem.environment()]
        setup, users = gather('setup'), gather('install')
        return {
            'environment': ''.join(f'{line}\n' for line in environment),
            'installation': f'{users}\nFor development, install the '
                            f'dependencies:\n\n{setup}' if users else setup,
            'execution': gather('run', 'show how to run it.'),
            'test': gather('test', 'show how to run the tests.'),
            'lint': gather('lint'),
            'types': gather('types'),
            'build': gather('build'),
        }

    def _published(self) -> list[Ecosystem]:
        return [package for project in self._projects
                for package in project.packages]

    def _command_names(self) -> list[str]:
        return list(dict.fromkeys(
            command for package in self._published()
            for command in package.commands()))

    def _packages(self) -> str:
        rows = []
        for package in self._published():
            commands = ', '.join(f'`{command}`'
                                 for command in package.commands())
            rows.append(f'|{package.kind} `{package.package()}` '
                        f'|{commands or "-"} |\n')
        return '|Package |Command |\n|:-|:-|\n' + ''.join(rows) \
            if rows else ''

    def _quickstart(self) -> str:
        installs = [line for package in self._published()
                    for line in package.install()]
        if not installs:
            return placeholder('show the shortest way to use this '
                               'repository.')
        helps = self._shell([f'{name} --help'
                             for name in self._command_names()])
        return '\n'.join(filter(None, [self._shell(installs), helps]))

    def _commands(self) -> str:
        return '\n'.join(
            f'### 0-{index}. `{name}`\n\n'
            f'{placeholder(f"describe what `{name}` does.")}\n'
            for index, name in enumerate(self._command_names(), 1))

    def _development(self) -> str:
        lines = ['- ' + placeholder('state the common environment, such as '
                                    'the operating system.') + '\n']
        for project in self._projects:
            if not project.is_root:
                path = f'./{project.directory}/'
                lines.append(
                    f'- [{project.directory}]({path}README.md) — '
                    f'{project.languages} sources under [{path}]({path})\n')
        if self._repository.has('CHANGELOG.md'):
            lines.append('- Release notes live in '
                         '[CHANGELOG.md](./CHANGELOG.md)\n')
        return ''.join(lines)

    @staticmethod
    def _shell(commands: list[str], missing: str = '') -> str:
        if not commands:
            return placeholder(missing) if missing else ''
        lines = ''.join(f'$ {command}\n' for command in commands)
        return f'```command\n{lines}```\n'
