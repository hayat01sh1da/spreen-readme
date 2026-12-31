# frozen_string_literal: true
# rbs_inline: enabled

require_relative 'test_helper'

class ProjectTest < RepositoryTest
  def test_every_directory_with_a_manifest_is_a_project
    write(GEM)
    write('package.json' => '{}', 'RubyGem/requirements.txt' => "pytest\n")
    root, gem = SpreenReadme::Project.all(repository).to_a

    assert_equal([true, 'Node.js'], [root&.root?, root&.languages])
    assert_equal(['RubyGem', 'Ruby and Python', 'Tidies things up.'],
                 [gem&.directory, gem&.languages, gem&.description])
    assert_equal(['neat-tool'], gem&.packages&.map(&:package))
  end
end
