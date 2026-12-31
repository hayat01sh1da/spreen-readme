# frozen_string_literal: true
# rbs_inline: enabled

require 'erb'

module SpreenReadme
  # The status badges of the workflows.
  class Badges
    # Workflows GitHub runs without a file in the repository.
    DYNAMIC = ['CodeQL', 'Dependabot Updates', 'Dependency Graph', 'pages-build-deployment'].freeze #: Array[String]

    # @rbs repository: Repository
    # @rbs return: void
    def initialize(repository)
      @repository = repository
    end

    # Release workflows run on tags only, so they get no badge of their own.
    # @rbs return: Array[String]
    def lines
      return [] if repository.slug.empty?

      sort(workflows.values.grep_v(/\ARelease\b/).map { |name| badge(name) })
    end

    # Drops the badges of workflows that are gone and adds the missing ones
    # to a README that has badges.
    # @rbs text: String
    # @rbs return: [String, Array[String]]
    def refresh(text)
      present = text.lines.select { |line| workflow_of(line) }
      dead    = present.reject { |line| alive?(workflow_of(line).to_s) }
      known   = present.map { |line| workflow_of(line) }
      missing = lines.reject { |line| known.include?(workflow_of(line)) }
      return [text, []] if present.empty? || (dead.empty? && missing.empty?)

      [replace(text, present, sort(present - dead + missing)), dead.map { |line| workflow_of(line).to_s }]
    end

    private

    attr_reader :repository #: Repository

    # Workflow names by file name.
    # @rbs return: Hash[String, String]
    def workflows
      @workflows ||= begin
        paths = repository.files.grep(%r{\A\.github/workflows/[^/]+\.ya?ml\z})
        named = paths.to_h do |path|
          name = repository.read(path)[/^name:(.*)$/, 1].to_s.strip
          [File.basename(path), name[/\A(["'])(.*)\1\z/, 2] || name]
        end
        named.reject { |_, name| name.empty? }
      end
    end

    # @rbs name: String
    # @rbs return: String
    def badge(name)
      url     = "https://github.com/#{repository.slug}"
      encoded = ERB::Util.url_encode(name)
      "[![Actions Status: #{name}](#{url}/workflows/#{encoded}/badge.svg)]" \
        "(#{url}/actions?query=workflow%3A%22#{encoded}%22)\n"
    end

    # The name of the workflow a line shows, nil when it is no badge of this
    # repository.
    # @rbs line: String
    # @rbs return: String?
    def workflow_of(line)
      return if repository.slug.empty? || !line.start_with?('[![')

      id = line[%r{#{Regexp.escape(repository.slug)}/(?:actions/)?workflows/([^/)]+)/badge\.svg}i, 1]
      return unless id

      name = id.gsub(/%\h\h/) { |code| code[1..].to_s.hex.chr }.force_encoding(Encoding::UTF_8).scrub
      workflows.fetch(name, name)
    end

    # @rbs name: String
    # @rbs return: bool
    def alive?(name)
      workflows.value?(name) || DYNAMIC.include?(name)
    end

    # @rbs badges: Array[String]
    # @rbs return: Array[String]
    def sort(badges)
      badges.sort_by { |line| workflow_label(line).downcase }
    end

    # @rbs line: String
    # @rbs return: String
    def workflow_label(line)
      line[/\A\[!\[(?:Actions Status: )?([^\]]*)/, 1].to_s
    end

    # Puts the new badges where the first one was.
    # @rbs text: String
    # @rbs old: Array[String]
    # @rbs new: Array[String]
    # @rbs return: String
    def replace(text, old, new)
      placed = false
      text.lines.map do |line|
        next line unless old.include?(line)
        next '' if placed

        placed = true
        new.join
      end.join
    end
  end
end
