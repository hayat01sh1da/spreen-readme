# frozen_string_literal: true
# rbs_inline: enabled

module SpreenReadme
  # A README split at its `##` headings.
  class Document
    Section = Struct.new(:heading, :body, keyword_init: true)

    NUMBER = /\A(##+\s+)\d+\.\s+/

    # Headings that serve the same purpose, so that a section is not added
    # to a README that has it under another name.
    ALIASES = {
      'quickstart' => ['quick start', 'getting started', 'installation', 'install', 'usage', 'execution'],
      'what each command does' => %w[command usage execution quickstart],
      'github actions' => ['github action', 'usage'],
      'development' => %w[contributing readmes],
      'environment' => ['common environment', 'requirements', 'prerequisites'],
      'installation' => ['install', 'setup', 'quickstart', 'quick start', 'getting started'],
      'execution' => ['usage', 'run', 'quickstart', 'quick start', 'getting started'],
      'unit test' => %w[test],
      'static code analysis' => %w[lint],
      'type checks' => ['type check'],
      'build' => %w[packaging]
    }.freeze #: Hash[String, Array[String]]

    attr_accessor :preamble #: String
    attr_reader :sections #: Array[untyped]

    # @rbs text: String
    # @rbs return: Document
    def self.parse(text)
      preamble = +''
      sections = [] #: Array[untyped]
      comment  = fence = false
      text.each_line do |line|
        fence = !fence if !comment && line.match?(/\A\s*(?:```|~~~)/)
        if !comment && !fence && line.match?(/\A##\s/)
          sections << Section.new(heading: line, body: +'')
        else
          (sections.empty? ? preamble : sections.last.body) << line
        end
        comment = open_comment?(line:, comment:) unless fence
      end
      new(preamble:, sections:)
    end

    # @rbs line: String
    # @rbs comment: bool
    # @rbs return: bool
    def self.open_comment?(line:, comment:)
      opening = line.rindex('<!--') || -1
      closing = line.rindex('-->') || -1
      opening == closing ? comment : opening > closing
    end

    # @rbs preamble: String
    # @rbs sections: Array[untyped]
    # @rbs return: void
    def initialize(preamble:, sections:)
      @preamble = preamble
      @sections = sections
    end

    # @rbs return: String
    def to_s
      preamble + sections.map { |section| section.heading + section.body }.join
    end

    # A heading without its number, in lower case.
    # @rbs heading: String
    # @rbs return: String
    def self.key(heading)
      heading.sub(NUMBER, '\1').sub(/\A##+\s+/, '').strip.downcase
    end

    # The section with this heading, or else one with the same purpose.
    # @rbs heading: String
    # @rbs return: untyped
    def find(heading)
      wanted = self.class.key(heading)
      sections.find { |section| self.class.key(section.heading) == wanted } ||
        [wanted, *ALIASES.fetch(wanted, [])].lazy.filter_map do |name|
          sections.find { |section| self.class.key(section.heading).match?(/\A#{Regexp.escape(name)}s?\b/) }
        end.first
    end

    # @rbs return: bool
    def numbered?
      sections.any? { |section| section.heading.match?(NUMBER) }
    end

    # Numbers the headings from 1, or takes the numbers away, and keeps the
    # links to them intact.
    # @rbs numbered: bool
    # @rbs return: void
    def renumber(numbered)
      moved = {} #: Hash[String, String]
      sections.each_with_index do |section, index|
        old  = section.heading
        bare = old.sub(NUMBER, '\1')
        section.heading = numbered ? bare.sub(/\A##\s+/, "## #{index + 1}. ") : bare
        moved[anchor(old)] = anchor(section.heading)
        section.body = section.body.gsub(/^(###+ )\d+-(\d+)\./) { |line| subheading(line, index, numbered, moved) }
      end
      relink(moved)
    end

    private

    # @rbs line: String
    # @rbs index: Integer
    # @rbs numbered: bool
    # @rbs moved: Hash[String, String]
    # @rbs return: String
    def subheading(line, index, numbered, moved)
      marker, number = line.match(/\A(#+ )\d+-(\d+)\./).to_a.drop(1)
      moved[anchor(line)] = anchor("#{index + 1}-#{number}.")
      numbered ? "#{marker}#{index + 1}-#{number}." : marker.to_s
    end

    # @rbs moved: Hash[String, String]
    # @rbs return: void
    def relink(moved)
      changed = moved.reject { |old, new| old == new }
      return if changed.empty?

      link = ->(text) { text.gsub(/\]\(#([^()\s]+)\)/) { "](##{target(::Regexp.last_match(1).to_s, changed)})" } }
      self.preamble = link.call(preamble)
      sections.each { |section| section.body = link.call(section.body) }
    end

    # A subheading is known by its number only, so its title is kept.
    # @rbs id: String
    # @rbs changed: Hash[String, String]
    # @rbs return: String
    def target(id, changed)
      return changed.fetch(id) if changed.key?(id)

      number = id[/\A\d+-\d+(?=-)/]
      number && changed.key?(number) ? id.sub(number, changed.fetch(number)) : id
    end

    # The id GitHub gives a heading.
    # @rbs heading: String
    # @rbs return: String
    def anchor(heading)
      heading.sub(/\A#+\s+/, '').strip.downcase.gsub(/[^\p{Word}\- ]/, '').tr(' ', '-')
    end
  end
end
