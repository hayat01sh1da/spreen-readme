# frozen_string_literal: true
# rbs_inline: enabled

require 'minitest/autorun'
require_relative '../lib/spreen_readme'

class PlaceholderTest < Minitest::Test
  def test_placeholders_are_found_in_text
    text = "A #{SpreenReadme::Placeholder.for('say `a_b`.')} and _TODO: open\n_TODO: b._\n"

    assert_equal(['_TODO: say `a_b`._', '_TODO: b._'], SpreenReadme::Placeholder.list(text))
  end

  def test_text_of_placeholders_only
    assert(SpreenReadme::Placeholder.only?("\n_TODO: a._\n\n_TODO: b._\n"))
    refute(SpreenReadme::Placeholder.only?("- _TODO: a._\n"))
  end

  def test_unfinished_placeholders_are_quick
    assert_empty(SpreenReadme::Placeholder.list('_TODO: ' * 50_000))
  end
end
