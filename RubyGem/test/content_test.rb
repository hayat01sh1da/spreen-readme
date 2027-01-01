# frozen_string_literal: true
# rbs_inline: enabled

require_relative 'test_helper'

class ContentTest < RepositoryTest
  def test_the_packages_give_the_values
    write(GEM)
    values = content.root

    assert_equal(['neat-tool', 'Tidies things up.'], values.values_at('name', 'description'))
    assert_equal("|Package |Command |\n|:-|:-|\n|RubyGems gem `neat-tool` |`neat` |\n", values['packages'])
    assert_equal("### 0-1. `neat`\n\n_TODO: describe what `neat` does._\n", values['commands'])
  end

  def test_parts_that_do_not_apply_are_empty
    values = content.root

    assert_equal('_TODO: describe what this repository does._', values['description'])
    assert_equal(['', '', ''], values.values_at('packages', 'commands', 'action'))
  end

  def test_a_directory_has_the_commands_of_its_language
    write(GEM)
    projects = SpreenReadme::Project.all(repository)
    values   = SpreenReadme::Content.new(repository:, projects:).directory(projects.fetch(0))

    assert_equal("- Ruby 4.1.0\n- Bundler 4.1.4\n", values['environment'])
    assert_equal("```command\n$ bundle exec rake\n```\n", values['test'])
  end

  private

  # @rbs return: SpreenReadme::Content
  def content
    SpreenReadme::Content.new(repository:, projects: SpreenReadme::Project.all(repository))
  end
end
