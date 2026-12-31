# frozen_string_literal: true
# rbs_inline: enabled

require 'optparse'

module SpreenReadme
  # Command line interface behind the `readme-update` executable.
  class CLI
    # @rbs argv: Array[String]
    # @rbs return: Integer
    def self.start(argv = ARGV)
      new(argv).run
    end

    # @rbs argv: Array[String]
    # @rbs return: void
    def initialize(argv)
      @argv    = argv.dup
      @options = {} #: Hash[Symbol, untyped]
      @action  = :update_readmes
    end

    # @rbs return: Integer
    def run
      parser.parse!(argv)
      raise Error, "Unexpected arguments: #{argv.join(' ')}" unless argv.empty?

      __send__(action)
    rescue Error, SystemCallError, OptionParser::ParseError => e
      warn e.message
      1
    end

    private

    attr_reader :argv #: Array[String]
    attr_reader :options #: Hash[Symbol, untyped]
    attr_reader :action #: Symbol

    # @rbs return: Integer
    def update_readmes
      application = Application.new(**options)
      application.run
      report(application)
      write_outputs(changed: application.changed?, placeholders: application.placeholders.values.sum)
      options[:check] && application.changed? ? 1 : 0
    end

    # @rbs application: Application
    # @rbs return: void
    def report(application)
      created, updated = options[:check] ? ['Missing', 'Out of date'] : %w[Created Updated]
      application.created.each { |path| puts "#{created}: #{path}" }
      application.updated.each { |path| puts "#{updated}: #{path}" }
      puts 'Every README is up to date.' unless application.changed?
      application.notices.each { |notice| puts "Note: #{notice}" }
      application.placeholders.each { |path, count| puts "To fill in: #{path} (#{count} TODO)" }
    end

    # Step outputs for the workflow that runs the command.
    # @rbs **outputs: untyped
    # @rbs return: void
    def write_outputs(**outputs)
      path = ENV.fetch('GITHUB_OUTPUT', '')
      return if path.empty?

      File.write(path, outputs.map { |key, value| "#{key}=#{value}\n" }.join, mode: 'a')
    end

    # @rbs return: Integer
    def print_version
      puts VERSION
      0
    end

    # @rbs return: Integer
    def print_help
      puts parser
      0
    end

    # @rbs return: OptionParser
    def parser
      @parser ||= OptionParser.new('Usage: readme-update [options]') do |opt|
        opt.on('--path DIR', 'Repository to update (default: .)') { |value| options[:path] = value }
        opt.on('--template PATH', 'Template of the README at the root') { |value| options[:template] = value }
        opt.on('--directory-template PATH', 'Template of the READMEs of the language directories') do |value|
          options[:directory_template] = value
        end
        opt.on('--root-only', 'Leave the READMEs of the language directories alone') { options[:root_only] = true }
        opt.on('--check', 'Change nothing; exit with 1 when a README is missing or out of date') do
          options[:check] = true
        end
        opt.on('--version', 'Print the version') { @action = :print_version }
        opt.on('-h', '--help', 'Print this help') { @action = :print_help }
      end
    end
  end
end
