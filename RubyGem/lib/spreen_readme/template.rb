# frozen_string_literal: true
# rbs_inline: enabled

module SpreenReadme
  # A README with `{{variables}}`. Unknown variables become placeholders, and
  # a section that turns out empty is left out.
  class Template
    VARIABLE = /(?<!\$)\{\{\s*([\w-]+)\s*\}\}/

    ROOT = <<~MARKDOWN
      {{badges}}

      # {{name}}

      {{description}}

      {{packages}}

      ## 1. Quickstart

      {{quickstart}}

      ## 2. What Each Command Does

      {{commands}}

      ## 3. GitHub Actions

      {{action}}

      ## 4. Development

      {{development}}
    MARKDOWN

    DIRECTORY = <<~MARKDOWN
      ## 1. Environment

      {{environment}}

      ## 2. Installation

      {{installation}}

      ## 3. Execution

      {{execution}}

      ## 4. Unit Test

      {{test}}

      ## 5. Static Code Analysis

      {{lint}}

      ## 6. Type Checks

      {{types}}

      ## 7. Build

      {{build}}
    MARKDOWN

    # For a repository whose project is at the root.
    ROOT_PROJECT = <<~MARKDOWN.freeze
      {{badges}}

      # {{name}}

      {{description}}

      {{packages}}

      #{DIRECTORY}
      ## 8. GitHub Actions

      {{action}}

      ## 9. Development

      {{development}}
    MARKDOWN

    # @rbs text: String
    # @rbs return: void
    def initialize(text)
      @text = text
    end

    # @rbs values: Hash[String, String]
    # @rbs return: Document
    def render(values)
      document = Document.parse(@text)
      numbered = document.numbered?
      document.preamble = fill(document.preamble, values)
      document.sections.each { |section| section.heading = fill(section.heading, values) }
      document.sections.reject! { |section| section.body.match?(VARIABLE) && blank?(section, values) }
      document.renumber(numbered)
      document.sections.last.body = "#{document.sections.last.body.rstrip}\n" if document.sections.any?
      document
    end

    private

    # Fills the section and tells whether nothing came out of it.
    # @rbs section: untyped
    # @rbs values: Hash[String, String]
    # @rbs return: bool
    def blank?(section, values)
      section.body = fill(section.body, values)
      section.body.strip.empty?
    end

    # @rbs text: String
    # @rbs values: Hash[String, String]
    # @rbs return: String
    def fill(text, values)
      return text unless text.match?(VARIABLE)

      filled = text.gsub(VARIABLE) do
        name = ::Regexp.last_match(1).to_s
        values.fetch(name) { Placeholder.for("#{name}.") }.rstrip
      end
      filled = filled.gsub(/\n{3,}/, "\n\n")
      text.start_with?("\n") ? filled : filled.sub(/\A\n+/, '')
    end
  end
end
