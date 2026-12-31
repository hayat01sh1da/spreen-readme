# frozen_string_literal: true
# rbs_inline: enabled

require 'minitest/autorun'
require_relative '../lib/spreen_readme'

class TemplateTest < Minitest::Test
  TEXT = "# {{name}}\n\n## 1. Setup\n\n{{setup}}\n\n## 2. Contact\n\nAsk {{contact}}, keep ${{ secrets.TOKEN }}.\n"

  def test_variables_are_filled
    assert_equal("# neat\n\n## 1. Setup\n\nRun it.\n\n## 2. Contact\n\nAsk _TODO: contact._, " \
                 "keep ${{ secrets.TOKEN }}.\n", render('name' => 'neat', 'setup' => "Run it.\n"))
  end

  def test_empty_sections_are_left_out
    assert_equal("# neat\n\n## 1. Contact\n\nAsk me, keep ${{ secrets.TOKEN }}.\n",
                 render('name' => 'neat', 'setup' => '', 'contact' => 'me'))
  end

  private

  # @rbs values: Hash[String, String]
  # @rbs return: String
  def render(values)
    SpreenReadme::Template.new(TEXT).render(values).to_s
  end
end
