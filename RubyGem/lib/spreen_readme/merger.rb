# frozen_string_literal: true
# rbs_inline: enabled

module SpreenReadme
  # Brings an existing README up to date. What people wrote stays: only
  # placeholders, pinned versions and artifact names are replaced. Sections are
  # added when a template asks for them, because that renumbers the headings
  # other files may link to.
  class Merger
    VERSION_LINE = /^(- (Ruby|Bundler|Python|Node)(?:\.js)? v?)(\d[\w.-]*)$/

    # @rbs rendered: Document
    # @rbs values: Hash[String, String]
    # @rbs ecosystems: Array[Ecosystem::Base] -- the ones the README is about
    # @rbs add: bool -- whether missing sections are added
    # @rbs return: void
    def initialize(rendered:, values:, ecosystems:, add:)
      @rendered   = rendered
      @values     = values
      @ecosystems = ecosystems
      @add        = add
    end

    # @rbs text: String
    # @rbs return: String
    def merge(text)
      document = Document.parse(text)
      return rendered.to_s if text.strip.empty?

      replace_placeholders(document)
      add_sections(document) if @add
      refresh_versions(document)
      refresh_artifacts(document.to_s)
    end

    private

    attr_reader :rendered #: Document
    attr_reader :values #: Hash[String, String]
    attr_reader :ecosystems #: Array[Ecosystem::Base]

    # @rbs document: Document
    # @rbs return: void
    def replace_placeholders(document)
      description = values['description'].to_s
      if Placeholder.list(description).empty?
        missing = Placeholder.for('describe what this repository does.')
        document.preamble = document.preamble.sub(missing) { description }
      end
      rendered.sections.each do |section|
        current = document.find(section.heading)
        next unless current && Placeholder.only?(current.body) && !Placeholder.only?(section.body)

        current.body = spaced(section.body, last: current.equal?(document.sections.last))
      end
    end

    # @rbs document: Document
    # @rbs return: void
    def add_sections(document)
      position = 0
      added    = rendered.sections.count do |section|
        found = document.find(section.heading)
        if found
          position = [position, document.sections.index(found).to_i + 1].max
          next false
        end

        insert(document, position, section)
        position += 1
      end
      document.renumber(@numbered) if added.positive?
    end

    # @rbs document: Document
    # @rbs position: Integer
    # @rbs section: untyped
    # @rbs return: void
    def insert(document, position, section)
      @numbered = document.sections.empty? ? rendered.numbered? : document.numbered? if @numbered.nil?
      last      = position == document.sections.length
      separate(document) if last
      body = spaced(section.body, last:)
      document.sections.insert(position, Document::Section.new(heading: section.heading, body:))
    end

    # Ends the text before a new last section with one empty line.
    # @rbs document: Document
    # @rbs return: void
    def separate(document)
      if document.sections.empty?
        document.preamble = spaced(document.preamble, last: false)
      else
        document.sections.last.body = spaced(document.sections.last.body, last: false)
      end
    end

    # @rbs body: String
    # @rbs last: bool
    # @rbs return: String
    def spaced(body, last:)
      "#{body.rstrip}\n#{"\n" unless last}"
    end

    # @rbs document: Document
    # @rbs return: void
    def refresh_versions(document)
      current = values['environment'].to_s.scan(VERSION_LINE).to_h { |_, name, version| [name, version] }
      document.sections.each do |section|
        next unless Document.key(section.heading).include?('environment')

        section.body = section.body.gsub(VERSION_LINE) do
          prefix, name, version = ::Regexp.last_match.to_a.drop(1).map(&:to_s)
          "#{prefix}#{current.fetch(name.to_s, version)}"
        end
      end
    end

    # @rbs text: String
    # @rbs return: String
    def refresh_artifacts(text)
      ecosystems.flat_map(&:artifacts).reduce(text) do |result, (pattern, name)|
        result.gsub(pattern) { name }
      end
    end
  end
end
