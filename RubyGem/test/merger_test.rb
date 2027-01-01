# frozen_string_literal: true
# rbs_inline: enabled

require_relative 'test_helper'

class MergerTest < RepositoryTest
  RENDERED = "# neat\n\n## 1. Environment\n\n- Ruby 4.1.0\n\n## 2. Build\n\nBuild it.\n"

  def test_only_facts_change
    write(GEM)
    text = "# Mine\n\n## 1. Environment\n\n- Ruby 3.4.1\n- Docker 29\n\nSee neat-tool-0.9.0.gem.\n"

    assert_equal(text.sub('3.4.1', '4.1.0').sub('0.9.0', '1.2.0'), merge(text, add: false))
  end

  def test_a_placeholder_gives_way_to_the_answer
    assert_equal("## Build\n\nBuild it.\n", merge("## Build\n\n_TODO: say how._\n", add: false))
  end

  def test_missing_sections_are_added_on_request
    assert_equal("# Mine\n\n## 1. Environment\n\n- Ruby 4.1.0\n\n## 2. Build\n\nMine.\n",
                 merge("# Mine\n\n## 1. Build\n\nMine.\n", add: true))
  end

  private

  # @rbs text: String
  # @rbs add: bool
  # @rbs return: String
  def merge(text, add:)
    values = { 'description' => 'Neat.', 'environment' => "- Ruby 4.1.0\n" }
    ruby   = SpreenReadme::Ecosystem::Ruby.new(repository:, directory: 'RubyGem')
    SpreenReadme::Merger.new(rendered: SpreenReadme::Document.parse(RENDERED), values:, ecosystems: [ruby],
                             add:).merge(text)
  end
end
