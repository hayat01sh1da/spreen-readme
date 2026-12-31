# frozen_string_literal: true
# rbs_inline: enabled

module SpreenReadme
  module Ecosystem
    # Python libraries and other Python projects.
    class Python < Base
      MANIFEST = /\A(?:pyproject\.toml|requirements\.txt|setup\.py)\z/

      # @rbs return: String
      def language = 'Python'

      # @rbs return: Array[String]
      def environment
        python = pinned('.python-version')
        python = field('requires-python') if python.empty?
        [version_line('Python', python)]
      end

      # @rbs return: String
      def kind = 'PyPI library'

      # @rbs return: String
      def package = field('name')

      # @rbs return: String
      def description = field('description')

      # @rbs return: Array[String]
      def commands
        table('project.scripts').scan(/^["']?([\w.-]+)["']?\s*=/).flatten.map(&:to_s)
      end

      # @rbs return: Array[String]
      def install
        return [] if package.empty?

        ["#{commands.empty? ? 'pip' : 'pipx'} install #{package}"]
      end

      # @rbs return: Array[String]
      def setup
        ["pip install #{file?('requirements.txt') ? '-r requirements.txt' : '-e .'}"]
      end

      # @rbs return: Array[String]
      def run = file?('manage.py') ? ['python manage.py runserver'] : super

      # @rbs return: Array[String]
      def test
        return ['pytest'] if library?('pytest') || project.match?(/^\[tool\.pytest/)

        file?('manage.py') ? ['python manage.py test'] : []
      end

      # @rbs return: Array[String]
      def lint
        { 'flake8' => 'flake8 .', 'ruff' => 'ruff check .' }.select { |name, _| library?(name) }.values
      end

      # @rbs return: Array[String]
      def types
        { 'mypy' => 'mypy .', 'pyright' => 'pyright' }.select { |name, _| library?(name) }.values
      end

      # @rbs return: Array[String]
      def build
        return [] if package.empty?

        ['python -m build', "#{commands.empty? ? 'pip' : 'pipx'} install ./dist/#{wheel}-#{version}-py3-none-any.whl"]
      end

      # @rbs return: Array[[Regexp, String]]
      def artifacts
        return [] if package.empty? || version == 'X.Y.Z'

        [[/(?<![\w-])#{Regexp.escape(wheel)}-\d+(?:\.\w+)+-py3-none-any\.whl\b/,
          "#{wheel}-#{version}-py3-none-any.whl"]]
      end

      private

      # @rbs return: String
      def project = @project ||= read('pyproject.toml')

      # The lines of one TOML table.
      # @rbs name: String
      # @rbs return: String
      def table(name)
        project[/^\[#{Regexp.escape(name)}\][^\n]*\n(.*?)(?=^\[|\z)/m, 1].to_s
      end

      # @rbs name: String
      # @rbs return: String
      def field(name)
        match = table('project').match(/^#{name}\s*=\s*(["'])(.*?)\1/)
        match ? match[2].to_s : ''
      end

      # @rbs return: String
      def version
        given = field('version')
        given.empty? ? 'X.Y.Z' : given
      end

      # @rbs return: String
      def wheel = package.gsub(/[-_.]+/, '_').downcase

      # @rbs name: String
      # @rbs return: bool
      def library?(name)
        pattern = /(?<![\w-])#{Regexp.escape(name)}(?![\w-])/
        read('requirements.txt').lines.any? { |line| line.match?(/\A#{pattern}/) } ||
          project.match?(/^\s*(?:[\w-]+\s*=\s*\[.*)?["']#{pattern}/)
      end
    end
  end
end
