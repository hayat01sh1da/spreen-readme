# frozen_string_literal: true
# rbs_inline: enabled

module SpreenReadme
  # The inputs of the GitHub Action a repository publishes.
  class Action
    PATHS = %w[action.yml action.yaml].freeze #: Array[String]

    # @rbs repository: Repository
    # @rbs return: void
    def initialize(repository)
      @repository = repository
      @text       = PATHS.map { |path| repository.read(path) }.find { |text| !text.empty? }.to_s
    end

    # @rbs return: String
    def section
      return '' if @text.empty? || repository.slug.empty?

      [usage, table].reject(&:empty?).join("\n")
    end

    private

    attr_reader :repository #: Repository

    # @rbs return: String
    def usage
      tag      = repository.tag
      required = inputs.select { |_, fields| fields['required'] == 'true' }.keys
      with     = required.map { |name| "    #{name}: # required\n" }
      "```yaml\n- uses: #{repository.slug}@#{tag.empty? ? 'v1' : tag}\n#{"  with:\n" if with.any?}#{with.join}```\n"
    end

    # @rbs return: String
    def table
      return '' if inputs.empty?

      rows = inputs.map do |name, fields|
        default = fields['default'].to_s
        "|`#{name}` |#{default.empty? ? '-' : code(default)} |#{cell(fields['description'].to_s)} |\n"
      end
      "|Input |Default |Description |\n|:-|:-|:-|\n#{rows.join}"
    end

    # Markdown for a table cell. A pipe that is already escaped counts as one.
    # @rbs text: String
    # @rbs return: String
    def cell(text)
      text.gsub('\\|', '|').split(/(`[^`]*`)/).map do |part|
        quoted = part.start_with?('`') && part.length > 1
        quoted && part.include?('|') ? code(part[1..-2].to_s) : part.gsub('|', '&#124;')
      end.join
    end

    # @rbs text: String
    # @rbs return: String
    def code(text)
      return "`#{text}`" unless text.match?(/[|`]/)

      "<code>#{text.gsub(/[^\w\s]/) { |char| "&##{char.ord};" }}</code>"
    end

    # The part of YAML that action metadata uses: two nested levels of plain,
    # quoted and folded values.
    # @rbs return: Hash[String, Hash[String, String]]
    def inputs
      @inputs ||= begin
        found = {} #: Hash[String, Hash[String, String]]
        name = field = ''
        @text[/^inputs:[^\n]*\n(.*?)(?=^\S|\z)/m, 1].to_s.each_line(chomp: true) do |line|
          case line
          when /\A {2}([\w-]+):/
            name = ::Regexp.last_match(1).to_s
            found[name] = {} #: Hash[String, String]
          when /\A {4}([\w-]+):\s*(.*)\z/
            field = ::Regexp.last_match(1).to_s
            (found[name] ||= {})[field] = scalar(::Regexp.last_match(2).to_s)
          when /\A {6,}(\S.*)\z/
            value = (found[name] ||= {})
            value[field] = "#{value[field]} #{::Regexp.last_match(1)}".strip
          end
        end
        found
      end
    end

    # @rbs value: String
    # @rbs return: String
    def scalar(value)
      return '' if value.match?(/\A[>|][+-]?\z/)

      value[/\A(["'])(.*)\1\z/, 2] || value
    end
  end
end
