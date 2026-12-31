# frozen_string_literal: true
# rbs_inline: enabled

require_relative 'test_helper'

class BadgesTest < RepositoryTest
  # @rbs name: String
  # @rbs return: String
  def badge(name)
    url = 'https://github.com/me/neat-tool'
    "[![Actions Status: #{name}](#{url}/workflows/#{name}/badge.svg)](#{url}/actions?query=workflow%3A%22#{name}%22)\n"
  end

  def test_dead_badges_go_and_missing_ones_come
    write('.github/workflows/lint.yml' => "name: Lint\n", '.github/workflows/ci.yml' => "name: 'CI'\n",
          'README.md' => "#{badge('CodeQL')}#{badge('Gone')}#{badge('Lint')}\n# Mine\n")

    assert_equal(["#{badge('CI')}#{badge('CodeQL')}#{badge('Lint')}\n# Mine\n", ['Gone']], refresh)
  end

  def test_a_readme_without_badges_stays_without
    write('.github/workflows/ci.yml' => "name: CI\n", 'README.md' => "# Mine\n")

    assert_equal("# Mine\n", refresh.first)
  end

  def test_badges_that_name_the_file_are_recognised
    line = '[![CI](https://github.com/me/neat-tool/actions/workflows/ci.yml/badge.svg)](https://example.invalid)'
    write('.github/workflows/ci.yml' => "name: CI\n", 'README.md' => "#{line}\n")

    assert_equal("#{line}\n", refresh.first)
  end

  def test_release_workflows_get_no_badge
    write('.github/workflows/a.yml' => "name: \"CI\"\n", '.github/workflows/b.yml' => "name: Release - Gem\n")

    assert_equal([badge('CI')], SpreenReadme::Badges.new(repository).lines)
  end

  private

  # @rbs return: [String, Array[String]]
  def refresh
    SpreenReadme::Badges.new(repository).refresh(read)
  end
end
