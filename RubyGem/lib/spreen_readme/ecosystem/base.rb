# frozen_string_literal: true
# rbs_inline: enabled

module SpreenReadme
  module Ecosystem
    # What one language says about a directory. Everything is read from the
    # files; nothing of the project is executed.
    class Base
      # @rbs repository: Repository
      # @rbs directory: String
      # @rbs return: void
      def initialize(repository:, directory:)
        @repository = repository
        @directory  = directory
      end

      # @rbs return: String
      def language = raise(NotImplementedError)

      # `- Ruby 4.1.0` lines.
      # @rbs return: Array[String]
      def environment = []

      # The kind of the package, such as `RubyGems gem`.
      # @rbs return: String
      def kind = ''

      # The name of the package, empty when the directory holds none.
      # @rbs return: String
      def package = ''

      # @rbs return: String
      def description = ''

      # The commands the package installs.
      # @rbs return: Array[String]
      def commands = []

      # How a user installs the package.
      # @rbs return: Array[String]
      def install = []

      # How a developer installs the dependencies.
      # @rbs return: Array[String]
      def setup = []

      # @rbs return: Array[String]
      def run = commands.map { |command| "#{command} --help" }

      # @rbs return: Array[String]
      def test = []

      # @rbs return: Array[String]
      def lint = []

      # @rbs return: Array[String]
      def types = []

      # @rbs return: Array[String]
      def build = []

      # File names that contain the version, as a pattern and what it becomes.
      # @rbs return: Array[[Regexp, String]]
      def artifacts = []

      private

      attr_reader :repository #: Repository
      attr_reader :directory #: String

      # @rbs name: String
      # @rbs return: String
      def path(name)
        directory == '.' ? name : "#{directory}/#{name}"
      end

      # @rbs name: String
      # @rbs return: bool
      def file?(name) = repository.file?(path(name))

      # @rbs name: String
      # @rbs return: String
      def read(name) = repository.read(path(name))

      # The files directly in the directory or below it.
      # @rbs pattern: Regexp
      # @rbs return: Array[String]
      def files(pattern)
        prefix = directory == '.' ? '' : "#{directory}/"
        repository.files.filter_map do |file|
          name = file.delete_prefix(prefix)
          name if file.start_with?(prefix) && name.match?(pattern)
        end
      end

      # The first line of a version file here or at the root.
      # @rbs *names: String
      # @rbs return: String
      def pinned(*names)
        names.flat_map { |name| [read(name), repository.read(name)] }
             .filter_map { |text| text[/\A\s*v?(\d[\w.-]*)/, 1] }.first.to_s
      end

      # `- Ruby 4.1.0`, or a placeholder.
      # @rbs name: String
      # @rbs version: String
      # @rbs return: String
      def version_line(name, version)
        version.empty? ? "- #{Placeholder.for("state the #{name} version.")}" : "- #{name} #{version}"
      end
    end
  end
end
