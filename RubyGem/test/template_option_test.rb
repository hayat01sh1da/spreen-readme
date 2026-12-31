# frozen_string_literal: true
# rbs_inline: enabled

require_relative 'test_helper'

class TemplateOptionTest < RepositoryTest
  TEMPLATE = <<~MARKDOWN
    # {{name}}

    ## 1. Setup

    {{installation}}

    ## 2. Action

    {{action}}

    ## 3. Contact

    Ask {{contact}} and keep ${{ secrets.TOKEN }}.
  MARKDOWN

  def setup
    super
    @template = File.join(Dir.mktmpdir, 'template.md')
    File.write(template, TEMPLATE)
    write('requirements.txt' => "pytest\n")
  end

  def teardown
    super
    FileUtils.remove_entry(File.dirname(template))
  end

  def test_variables_are_filled_and_empty_sections_left_out
    readme_update('--template', template)

    assert_equal("# neat-tool\n\n## 1. Setup\n\n```command\n$ pip install -r requirements.txt\n```\n\n" \
                 "## 2. Contact\n\nAsk _TODO: contact._ and keep ${{ secrets.TOKEN }}.\n", read)
  end

  def test_missing_sections_are_added_and_links_follow
    write('README.md' => "# Mine\n\nSee [usage](#1-usage) and [b](#1-1-b).\n\n## 1. Usage\n\n### 1-1. B\n\nText\n\n" \
                         "## 2. Contact\n\nMe\n")
    readme_update('--template', template)

    assert_equal(['## 1. Setup', '## 2. Usage', '### 2-1. B', '## 3. Contact'], read.scan(/^##.*/))
    assert_includes(read, 'See [usage](#2-usage) and [b](#2-1-b).')
    assert_includes(read, "## 3. Contact\n\nMe\n")
  end

  def test_the_action_section_lists_the_inputs
    write('action.yml' => "name: Neat\ninputs:\n  mode:\n    description: >-\n      How to\n      tidy | clean\n    " \
                          "required: true\n  depth:\n    description: 'Levels'\n    default: '2'\nruns:\n")
    readme_update('--template', template)

    assert_includes(read, "- uses: me/neat-tool@v1\n  with:\n    mode: # required\n")
    assert_includes(read, "|`mode` |- |How to tidy &#124; clean |\n|`depth` |`2` |Levels |\n")
  end

  def test_a_missing_template_is_an_error
    _, err, status = readme_update('--template', 'nowhere.md')

    assert_equal(1, status)
    assert_equal("Template `nowhere.md` does not exist\n", err)
  end

  private

  attr_reader :template #: String
end
