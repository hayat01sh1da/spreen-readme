import os
import re
from functools import cached_property

from .base import Ecosystem


class Ruby(Ecosystem):
    """Gems and other Ruby projects."""

    MANIFEST = re.compile(r'\A(?:Gemfile|[^.].*\.gemspec)\Z')
    language = 'Ruby'
    kind = 'RubyGems gem'

    def environment(self) -> list[str]:
        ruby = self._pinned('.ruby-version') \
            or self._field('required_ruby_version')
        bundler = re.search(r'^BUNDLED WITH\n\s+(\S+)',
                            self._read('Gemfile.lock'), re.MULTILINE)
        lines = [self._version_line('Ruby', ruby)]
        return lines + ([f'- Bundler {bundler[1]}'] if bundler else [])

    def package(self) -> str:
        return self._field('name')

    def description(self) -> str:
        return self._field('summary')

    def commands(self) -> list[str]:
        listed = re.search(r'\.executables\s*=\s*(?:%w)?\[([^\]]*)\]',
                           self._gemspec)
        if listed:
            return re.findall(r'[\w.-]+', listed[1], re.ASCII)
        if not self.package():
            return []
        return [os.path.basename(file)
                for file in self._files(r'\Aexe/[^/]+\Z')]

    def install(self) -> list[str]:
        return [f'gem install {self.package()}'] if self.package() else []

    def setup(self) -> list[str]:
        checksums = re.search(r'^CHECKSUMS$', self._read('Gemfile.lock'),
                              re.MULTILINE)
        return ['bundle install'] + (
            ['bundle lock --add-checksums'] if checksums else [])

    def run(self) -> list[str]:
        return ['bin/rails server'] if self._is_rails() else super().run()

    def test(self) -> list[str]:
        if self._has_gem('rspec') or self._has_gem('rspec-rails'):
            return ['bundle exec rspec']
        if self._is_rails():
            return ['bin/rails test']
        return ['bundle exec rake'] if re.search(
            r'TestTask|:test\b', self._read('Rakefile'), re.ASCII) else []

    def lint(self) -> list[str]:
        return ['bundle exec rubocop'] if self._has_gem('rubocop') else []

    def types(self) -> list[str]:
        if not self._has('Steepfile'):
            return []
        inline = ['bundle exec rbs-inline --output sig/generated/ .'] \
            if self._files(r'\Asig/generated/') else []
        return [*inline, 'bundle exec steep check']

    def build(self) -> list[str]:
        if not self.package():
            return []
        return [f'gem build {os.path.basename(self._gemspec_path)}',
                f'gem install ./{self.package()}-{self._version()}.gem']

    def artifacts(self) -> list[tuple[re.Pattern[str], str]]:
        version = self._version()
        if not self.package() or version == 'X.Y.Z':
            return []
        pattern = (rf'(?<![\w-]){re.escape(self.package())}'
                   r'-\d+(?:\.\w+)+\.gem\b')
        return [(re.compile(pattern, re.ASCII),
                 f'{self.package()}-{version}.gem')]

    @cached_property
    def _gemspec_path(self) -> str:
        return next(iter(self._files(r'\A[^/]+\.gemspec\Z')), '')

    @cached_property
    def _gemspec(self) -> str:
        return self._read(self._gemspec_path) if self._gemspec_path else ''

    def _field(self, name: str) -> str:
        match = re.search(rf'''\.{name}\s*=\s*(['"])(.*?)\1''', self._gemspec)
        return match[2] if match else ''

    def _version(self) -> str:
        given = self._field('version')
        if given:
            return given
        for file in self._files(r'\Alib/.*version\.rb\Z'):
            match = re.search(r'''VERSION\s*=\s*['"]([^'"]+)''',
                              self._read(file))
            if match:
                return match[1]
        return 'X.Y.Z'

    def _is_rails(self) -> bool:
        return self._has('bin/rails')

    def _has_gem(self, name: str) -> bool:
        declaration = (r'^\s*(?:gem|\w+\.add_\w*dependency)[\s(]+'
                       rf'''['"]{re.escape(name)}['"]''')
        return re.search(declaration,
                         f'{self._read("Gemfile")}\n{self._gemspec}',
                         re.MULTILINE | re.ASCII) is not None
