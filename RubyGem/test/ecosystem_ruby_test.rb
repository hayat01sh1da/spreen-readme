# frozen_string_literal: true
# rbs_inline: enabled

require_relative 'test_helper'

class EcosystemRubyTest < RepositoryTest
  def test_the_gemspec_describes_the_package
    write(GEM)
    ruby = SpreenReadme::Ecosystem::Ruby.new(repository:, directory: 'RubyGem')

    assert_equal(['neat-tool', 'Tidies things up.', ['neat']], [ruby.package, ruby.description, ruby.commands])
    assert_equal(['- Ruby 4.1.0', '- Bundler 4.1.4'], ruby.environment)
    assert_equal([['bundle exec rake'], ['bundle exec rubocop']], [ruby.test, ruby.lint])
  end

  def test_the_file_name_of_the_gem_follows_the_version
    write(GEM)
    pattern, name = SpreenReadme::Ecosystem::Ruby.new(repository:, directory: 'RubyGem').artifacts.fetch(0)

    assert_equal('a neat-tool-1.2.0.gem', 'a neat-tool-0.9.0.gem'.sub(pattern, name))
  end

  def test_a_directory_without_a_gemspec_is_no_package
    write('Gemfile' => "gem 'rspec'\n")
    ruby = SpreenReadme::Ecosystem::Ruby.new(repository:, directory: '.')

    assert_equal(['', ['bundle exec rspec']], [ruby.package, ruby.test])
    assert_empty(ruby.install)
  end

  def test_ruby_on_rails_brings_its_own_commands
    write('Gemfile' => "gem 'rails'\n", 'bin/rails' => '')
    ruby = SpreenReadme::Ecosystem::Ruby.new(repository:, directory: '.')

    assert_equal([['bin/rails server'], ['bin/rails test']], [ruby.run, ruby.test])
  end

  def test_ruby_on_rails_with_rspec
    write('Gemfile' => "gem 'rails'\ngem 'rspec-rails'\n", 'bin/rails' => '')
    ruby = SpreenReadme::Ecosystem::Ruby.new(repository:, directory: '.')

    assert_equal([['bin/rails server'], ['bundle exec rspec']], [ruby.run, ruby.test])
  end
end
