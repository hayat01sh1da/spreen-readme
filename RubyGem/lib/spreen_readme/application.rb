# frozen_string_literal: true
# rbs_inline: enabled

module SpreenReadme
  # Creates and updates the README at the root of a repository and the ones
  # of its language and framework directories.
  class Application
    README = /\Areadme(?:\.\w+)?\z/i

    attr_reader :created #: Array[String]
    attr_reader :updated #: Array[String]
    attr_reader :notices #: Array[String]
    attr_reader :placeholders #: Hash[String, Integer]

    # @rbs path: String
    # @rbs template: String?
    # @rbs directory_template: String?
    # @rbs root_only: bool
    # @rbs return: Application
    def self.run(path: '.', template: nil, directory_template: nil, root_only: false)
      new(path:, template:, directory_template:, root_only:).tap(&:run)
    end

    # Template paths are relative to the current directory.
    # @rbs path: String
    # @rbs template: String?
    # @rbs directory_template: String?
    # @rbs root_only: bool
    # @rbs check: bool
    # @rbs return: void
    def initialize(path: '.', template: nil, directory_template: nil, root_only: false, check: false)
      @repository         = Repository.new(path)
      @template           = load(template)
      @directory_template = load(directory_template)
      @root_only          = root_only
      @check              = check
      @created            = [] #: Array[String]
      @updated            = [] #: Array[String]
      @notices            = [] #: Array[String]
      @placeholders       = {} #: Hash[String, Integer]
    end

    # @rbs return: void
    def run
      own = projects.find(&:root?)
      process('.', @template, own ? Template::ROOT_PROJECT : Template::ROOT, content.root,
              projects.flat_map(&:ecosystems))
      return if @root_only

      projects.reject { |project| project.root? || covered?(project.directory) }.each do |project|
        process(project.directory, @directory_template, Template::DIRECTORY, content.directory(project),
                project.ecosystems)
      end
    end

    # @rbs return: bool
    def changed? = created.any? || updated.any?

    private

    attr_reader :repository #: Repository

    # @rbs return: Array[Project]
    def projects = @projects ||= Project.all(repository)

    # @rbs return: Content
    def content = @content ||= Content.new(repository:, projects:)

    # A directory without a README is left alone when the README of a directory
    # above it, other than the root, already speaks for it.
    # @rbs directory: String
    # @rbs return: bool
    def covered?(directory)
      parts = directory.split('/')
      return false if repository.file?(readme_in(directory))

      (1...parts.length).any? { |depth| repository.file?(readme_in(parts.first(depth).join('/'))) }
    end

    # @rbs path: String?
    # @rbs return: String?
    def load(path)
      return unless path
      raise Error, "Template `#{path}` does not exist" unless File.file?(path)

      File.read(path, encoding: 'UTF-8').scrub.gsub("\r\n", "\n")
    end

    # @rbs directory: String
    # @rbs template: String?
    # @rbs default: String
    # @rbs values: Hash[String, String]
    # @rbs ecosystems: Array[Ecosystem::Base]
    # @rbs return: void
    def process(directory, template, default, values, ecosystems)
      path = readme_in(directory)
      return notices << "#{path} is not Markdown and stays as it is" unless path.downcase.end_with?('.md')

      rendered = Template.new(template || default).render(values)
      current  = repository.read(path)
      result   = Merger.new(rendered:, values:, ecosystems:, add: !template.nil?).merge(current)
      save(path, current, badges(path, result))
    end

    # @rbs directory: String
    # @rbs return: String
    def readme_in(directory)
      prefix = directory == '.' ? '' : "#{directory}/"
      found  = repository.files.select { |file| file.start_with?(prefix) && file.delete_prefix(prefix).match?(README) }
      found.find { |file| file.downcase.end_with?('.md') } || found.first || "#{prefix}README.md"
    end

    # @rbs path: String
    # @rbs text: String
    # @rbs return: String
    def badges(path, text)
      result, dead = Badges.new(repository).refresh(text)
      dead.each { |name| notices << "#{path}: removed the badge of `#{name}`, which no longer exists" }
      result
    end

    # Files that use Windows line endings keep them.
    # @rbs path: String
    # @rbs current: String
    # @rbs result: String
    # @rbs return: void
    def save(path, current, result)
      count = Placeholder.list(result).length
      placeholders[path] = count if count.positive?
      return if result == current

      exists  = repository.file?(path)
      windows = exists && repository.raw(path).lines.first.to_s.end_with?("\r\n")
      (exists ? updated : created) << path
      repository.write(path:, content: windows ? result.gsub("\n", "\r\n") : result) unless @check
    end
  end
end
