# frozen_string_literal: true
# rbs_inline: enabled

require_relative 'test_helper'

class ActionTest < RepositoryTest
  def test_the_inputs_become_a_table
    write('action.yml' => "name: Neat\ninputs:\n  mode:\n    description: >-\n      Do `a|b`\n      or c \\| d\n    " \
                          "required: true\n  depth:\n    description: 'Levels'\n    default: 'x|y'\nruns:\n")

    assert_equal("```yaml\n- uses: me/neat-tool@v1\n  with:\n    mode: # required\n```\n\n" \
                 "|Input |Default |Description |\n|:-|:-|:-|\n" \
                 "|`mode` |- |Do <code>a&#124;b</code> or c &#124; d |\n" \
                 "|`depth` |<code>x&#124;y</code> |Levels |\n", SpreenReadme::Action.new(repository).section)
  end

  def test_a_repository_without_an_action_has_no_section
    assert_equal('', SpreenReadme::Action.new(repository).section)
  end
end
