# frozen_string_literal: true
# rbs_inline: enabled

require_relative 'test_helper'

class GitRepositoryTest < RepositoryTest
  def test_the_remote_names_the_repository
    assert_equal(['me/neat-tool', 'neat-tool', ''], [repository.slug, repository.name, repository.tag])
  end

  def test_ignored_files_are_left_out
    write('.gitignore' => "*.log\n", 'a.log' => '', 'b.txt' => "1\r\n2\r\n")

    assert_equal(['.gitignore', 'b.txt'], repository.files)
    assert_equal("1\n2\n", repository.read('b.txt'))
    assert_equal('', repository.read('a.log'))
  end

  def test_directories_of_dependencies_and_tests_are_skipped
    write('Gemfile' => '', 'one/Gemfile' => '', 'vendor/two/Gemfile' => '', '.three/Gemfile' => '')

    assert_equal(['.', 'one'], repository.directories_with(/\AGemfile\z/).sort)
  end
end
