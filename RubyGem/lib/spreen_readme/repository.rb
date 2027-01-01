# frozen_string_literal: true
# rbs_inline: enabled

require 'open3'

module SpreenReadme
  # The repository the READMEs describe.
  class Repository
    SKIPPED = %w[node_modules vendor test tests spec fixtures examples docs].freeze #: Array[String]

    attr_reader :root #: String

    # @rbs path: String
    # @rbs return: void
    def initialize(path = '.')
      @root = path
      @root = git('rev-parse', '--show-toplevel').strip
    end

    # Tracked files plus the ones not committed yet; .gitignore is honoured.
    # @rbs return: Array[String]
    def files
      @files ||= git('ls-files', '-z', '--cached', '--others', '--exclude-standard')
                 .split("\0").uniq.select { |path| File.file?(File.join(root, path)) }.sort
    end

    # @rbs path: String
    # @rbs return: bool
    def file?(path)
      files.include?(path)
    end

    # The text of a file with `\n` line endings, empty when it is missing.
    # @rbs path: String
    # @rbs return: String
    def read(path)
      file?(path) ? raw(path).gsub("\r\n", "\n") : ''
    end

    # @rbs path: String
    # @rbs return: String
    def raw(path)
      File.binread(File.join(root, path)).force_encoding(Encoding::UTF_8).scrub
    end

    # @rbs path: String
    # @rbs content: String
    # @rbs return: void
    def write(path:, content:)
      File.binwrite(File.join(root, path), content)
    end

    # `owner/name` on GitHub, empty when the remote is somewhere else.
    # @rbs return: String
    def slug
      @slug ||= [ENV.fetch('GITHUB_REPOSITORY', ''), remote[%r{github[^/:]*[:/]([^/:]+/[^/]+?)(?:\.git)?/?\z}, 1].to_s]
                .find { |value| !value.empty? }.to_s
    end

    # @rbs return: String
    def name
      slug.empty? ? File.basename(root) : slug.split('/').last.to_s
    end

    # The newest release tag, empty when there is none.
    # @rbs return: String
    def tag
      git('describe', '--tags', '--abbrev=0').strip
    rescue Error
      ''
    end

    # The directories that hold a file with one of these names, `.` for the
    # root.
    # @rbs pattern: Regexp
    # @rbs return: Array[String]
    def directories_with(pattern)
      found = files.select { |path| File.basename(path).match?(pattern) }.map { |path| File.dirname(path) }.uniq
      found.reject do |path|
        path != '.' && path.split('/').any? do |part|
          part.start_with?('.') || SKIPPED.include?(part)
        end
      end
    end

    private

    # @rbs return: String
    def remote
      git('remote', 'get-url', 'origin').strip
    rescue Error
      ''
    end

    # @rbs *arguments: String
    # @rbs return: String
    def git(*)
      output, error, status = Open3.capture3('git', '-C', root, *, binmode: true)
      raise Error, error.strip unless status.success?

      output.force_encoding(Encoding::UTF_8).scrub
    rescue SystemCallError
      raise Error, 'git is not installed'
    end
  end
end
