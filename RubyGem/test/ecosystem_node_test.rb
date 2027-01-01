# frozen_string_literal: true
# rbs_inline: enabled

require_relative 'test_helper'

class EcosystemNodeTest < RepositoryTest
  def test_the_scripts_become_commands
    write('package.json' => '{"name":"app","scripts":{"dev":"vite","test":"vitest"}}', 'pnpm-lock.yaml' => '',
          '.node-version' => "26.1.0\n")
    node = SpreenReadme::Ecosystem::Node.new(repository:, directory: '.')

    assert_equal([['- Node.js 26.1.0'], ['pnpm run dev']], [node.environment, node.run])
    assert_equal('', node.package)
  end

  def test_a_project_with_a_command_is_a_package
    write('package.json' => '{"name":"neat","bin":{"neat":"cli.js"}}')
    node = SpreenReadme::Ecosystem::Node.new(repository:, directory: '.')

    assert_equal(['neat', ['neat']], [node.package, node.commands])
  end
end
