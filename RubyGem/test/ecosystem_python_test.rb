# frozen_string_literal: true
# rbs_inline: enabled

require_relative 'test_helper'

class EcosystemPythonTest < RepositoryTest
  PYPROJECT = <<~TOML
    [project]
    name = "neat-tool"
    version = "1.2.0"
    description = "Tidies things up."

    [project.scripts]
    neat = "neat_tool.cli:main"
  TOML

  def test_the_project_file_describes_the_package
    write('PyPI/pyproject.toml' => PYPROJECT, 'PyPI/requirements.txt' => "pytest\n", '.python-version' => "3.14.2\n")
    python = SpreenReadme::Ecosystem::Python.new(repository:, directory: 'PyPI')

    assert_equal(['neat-tool', 'Tidies things up.', ['neat']], [python.package, python.description, python.commands])
    assert_equal(['- Python 3.14.2'], python.environment)
    assert_equal(['pipx install neat-tool'], python.install)
  end

  def test_requirements_alone_are_no_package
    write('requirements.txt' => "pytest\n")
    python = SpreenReadme::Ecosystem::Python.new(repository:, directory: '.')

    assert_equal(['', ['pip install -r requirements.txt']], [python.package, python.setup])
  end

  def test_django_brings_its_own_commands
    write('requirements.txt' => "Django\n", 'manage.py' => '')
    python = SpreenReadme::Ecosystem::Python.new(repository:, directory: '.')

    assert_equal([['python manage.py runserver'], ['python manage.py test']], [python.run, python.test])
  end

  def test_django_with_pytest
    write('requirements.txt' => "Django\npytest\n", 'manage.py' => '')
    python = SpreenReadme::Ecosystem::Python.new(repository:, directory: '.')

    assert_equal([['python manage.py runserver'], ['pytest']], [python.run, python.test])
  end
end
