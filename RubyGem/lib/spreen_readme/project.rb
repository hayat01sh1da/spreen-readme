# frozen_string_literal: true
# rbs_inline: enabled

module SpreenReadme
  # A directory that holds the manifest of at least one language.
  class Project
    ECOSYSTEMS = [Ecosystem::Ruby, Ecosystem::Python, Ecosystem::Node].freeze #: Array[untyped]

    attr_reader :directory #: String
    attr_reader :ecosystems #: Array[Ecosystem::Base]

    # @rbs repository: Repository
    # @rbs return: Array[Project]
    def self.all(repository)
      found = Hash.new { |hash, key| hash[key] = [] } #: Hash[String, Array[Ecosystem::Base]]
      ECOSYSTEMS.each do |ecosystem|
        repository.directories_with(ecosystem::MANIFEST).each do |directory|
          found[directory] << ecosystem.new(repository:, directory:)
        end
      end
      found.sort.map { |directory, ecosystems| new(directory:, ecosystems:) }
    end

    # @rbs directory: String
    # @rbs ecosystems: Array[Ecosystem::Base]
    # @rbs return: void
    def initialize(directory:, ecosystems:)
      @directory  = directory
      @ecosystems = ecosystems
    end

    # @rbs return: bool
    def root? = directory == '.'

    # @rbs return: Array[Ecosystem::Base]
    def packages = ecosystems.reject { |ecosystem| ecosystem.package.empty? }

    # @rbs return: String
    def description = ecosystems.map(&:description).find { |text| !text.empty? }.to_s

    # @rbs return: String
    def languages = ecosystems.map(&:language).join(' and ')
  end
end
