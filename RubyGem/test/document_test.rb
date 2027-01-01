# frozen_string_literal: true
# rbs_inline: enabled

require 'minitest/autorun'
require_relative '../lib/spreen_readme'

class DocumentTest < Minitest::Test
  TEXT = "# A\n\n[b](#1-usage)\n\n## 1. Usage\n\n### 1-1. C\n\n[c](#1-1-c)\n\n```\n## code\n```\n"

  def test_only_headings_outside_of_code_split_the_text
    document = SpreenReadme::Document.parse(TEXT)

    assert_equal(["## 1. Usage\n"], document.sections.map(&:heading))
    assert_equal(TEXT, document.to_s)
    assert_predicate(document, :numbered?)
  end

  def test_links_follow_the_numbers
    document = SpreenReadme::Document.parse(TEXT)
    document.sections.unshift(SpreenReadme::Document::Section.new(heading: "## Setup\n", body: "\n"))
    document.renumber(true)

    assert_equal(TEXT.sub('## 1. ', "## 1. Setup\n\n## 2. ").sub('### 1-1', '### 2-1')
                     .sub('#1-usage', '#2-usage').sub('#1-1-c', '#2-1-c'), document.to_s)
  end

  def test_a_section_is_found_by_its_purpose
    document = SpreenReadme::Document.parse(TEXT)

    assert_same(document.sections.first, document.find('## 4. Execution'))
    assert_nil(document.find('## Contact'))
  end

  def test_unfinished_links_are_quick
    document = SpreenReadme::Document.parse("## 2. A\n\n#{'](#!' * 50_000}\n")
    document.renumber(true)

    assert_equal("## 1. A\n", document.sections.first.heading)
  end
end
