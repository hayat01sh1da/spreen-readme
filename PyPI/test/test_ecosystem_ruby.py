from conftest import GEM, Project

from spreen_readme.ecosystem.ruby import Ruby
from spreen_readme.repository import Repository


def test_the_gemspec_describes_the_package(project: Project) -> None:
    project.write(GEM)
    ruby = Ruby(repository=Repository(str(project.root)), directory='RubyGem')

    assert ruby.package() == 'neat-tool'
    assert ruby.description() == 'Tidies things up.'
    assert ruby.commands() == ['neat']
    assert ruby.environment() == ['- Ruby 4.1.0', '- Bundler 4.1.4']
    assert ruby.test() == ['bundle exec rake']
    assert ruby.lint() == ['bundle exec rubocop']


def test_the_file_name_of_the_gem_follows_the_version(
        project: Project) -> None:
    project.write(GEM)
    pattern, name = Ruby(repository=Repository(str(project.root)),
                         directory='RubyGem').artifacts()[0]

    assert pattern.sub(name, 'a neat-tool-0.9.0.gem') == \
        'a neat-tool-1.2.0.gem'


def test_a_directory_without_a_gemspec_is_no_package(
        project: Project) -> None:
    project.write({'Gemfile': "gem 'rspec'\n"})
    ruby = Ruby(repository=Repository(str(project.root)), directory='.')

    assert (ruby.package(), ruby.install()) == ('', [])
    assert ruby.test() == ['bundle exec rspec']


def test_ruby_on_rails_brings_its_own_commands(project: Project) -> None:
    project.write({'Gemfile': "gem 'rails'\n", 'bin/rails': ''})
    ruby = Ruby(repository=Repository(str(project.root)), directory='.')

    assert ruby.run() == ['bin/rails server']
    assert ruby.test() == ['bin/rails test']


def test_ruby_on_rails_with_rspec(project: Project) -> None:
    project.write({'Gemfile': "gem 'rails'\ngem 'rspec-rails'\n",
                   'bin/rails': ''})
    ruby = Ruby(repository=Repository(str(project.root)), directory='.')

    assert ruby.run() == ['bin/rails server']
    assert ruby.test() == ['bundle exec rspec']
