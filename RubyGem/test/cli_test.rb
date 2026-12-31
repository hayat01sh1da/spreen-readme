# frozen_string_literal: true
# rbs_inline: enabled

require_relative 'test_helper'

class CLITest < RepositoryTest
  def test_start_prints_the_version
    assert_equal("#{SpreenReadme::VERSION}\n", readme_update('--version').first)
  end

  def test_start_prints_the_help
    assert_includes(readme_update('--help').first, 'Usage: readme-update [options]')
  end

  def test_start_rejects_an_unknown_option
    _, err, status = readme_update('--nope')

    assert_equal(1, status)
    assert_includes(err, 'invalid option: --nope')
  end

  def test_start_outside_a_repository
    Dir.mktmpdir do |directory|
      _, err, status = readme_update('--path', directory)

      assert_equal(1, status)
      assert_includes(err, 'not a git repository')
    end
  end

  def test_start_writes_step_outputs
    ENV['GITHUB_OUTPUT'] = File.join(root, '.git', 'output')
    readme_update

    assert_equal("changed=true\nplaceholders=3\n", read('.git/output'))
  end
end
