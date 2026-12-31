# frozen_string_literal: true
# rbs_inline: enabled

require 'fileutils'
require 'minitest/autorun'
require 'tmpdir'
require_relative '../lib/spreen_readme'

# A throwaway git repository per test.
class RepositoryTest < Minitest::Test
  GEMSPEC = <<~GEMSPEC
    Gem::Specification.new do |spec|
      spec.name        = 'neat-tool'
      spec.version     = NeatTool::VERSION
      spec.summary     = 'Tidies things up.'
      spec.executables = ['neat']
    end
  GEMSPEC
  GEM = {
    'RubyGem/neat-tool.gemspec' => GEMSPEC,
    'RubyGem/lib/neat_tool/version.rb' => "module NeatTool\n  VERSION = '1.2.0'\nend\n",
    'RubyGem/Gemfile' => "gem 'rubocop'\n",
    'RubyGem/Gemfile.lock' => "BUNDLED WITH\n  4.1.4\n",
    'RubyGem/Rakefile' => "Rake::TestTask.new\n",
    '.ruby-version' => "4.1.0\n"
  }.freeze #: Hash[String, String]

  def setup
    @repository_variable = ENV.delete('GITHUB_REPOSITORY')
    @output_variable     = ENV.delete('GITHUB_OUTPUT')
    @root = Dir.mktmpdir
    git('init', '--quiet')
    git('remote', 'add', 'origin', 'git@github.com:me/neat-tool.git')
  end

  def teardown
    ENV['GITHUB_REPOSITORY'] = @repository_variable
    ENV['GITHUB_OUTPUT']     = @output_variable
    FileUtils.remove_entry(root)
  end

  private

  attr_reader :root #: String

  # @rbs return: SpreenReadme::Repository
  def repository
    SpreenReadme::Repository.new(root)
  end

  # @rbs files: Hash[String, String]
  # @rbs return: void
  def write(files)
    files.each do |path, content|
      FileUtils.mkdir_p(File.dirname(File.join(root, path)))
      File.binwrite(File.join(root, path), content)
    end
  end

  # @rbs path: String
  # @rbs return: String
  def read(path = 'README.md')
    File.binread(File.join(root, path)).force_encoding(Encoding::UTF_8)
  end

  # @rbs *argv: String
  # @rbs return: untyped
  def readme_update(*argv)
    status = nil
    out, err = capture_io { status = SpreenReadme::CLI.start(['--path', root, *argv]) }
    [out, err, status]
  end

  # @rbs *arguments: String
  # @rbs return: void
  def git(*)
    system('git', '-C', root, *, exception: true)
  end
end
