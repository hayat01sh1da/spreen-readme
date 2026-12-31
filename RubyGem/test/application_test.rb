# frozen_string_literal: true
# rbs_inline: enabled

require_relative 'test_helper'

class ApplicationTest < RepositoryTest
  CREATED = <<~MARKDOWN
    [![Actions Status: CI - Gem](https://github.com/me/neat-tool/workflows/CI%20-%20Gem/badge.svg)](https://github.com/me/neat-tool/actions?query=workflow%3A%22CI%20-%20Gem%22)

    # neat-tool

    Tidies things up.

    |Package |Command |
    |:-|:-|
    |RubyGems gem `neat-tool` |`neat` |

    ## 1. Quickstart

    ```command
    $ gem install neat-tool
    ```

    ```command
    $ neat --help
    ```

    ## 2. What Each Command Does

    ### 2-1. `neat`

    _TODO: describe what `neat` does._

    ## 3. Development

    - _TODO: state the common environment, such as the operating system._
    - [RubyGem](./RubyGem/README.md) — Ruby sources under [./RubyGem/](./RubyGem/)
    - Release notes live in [CHANGELOG.md](./CHANGELOG.md)
  MARKDOWN

  def test_missing_readmes_are_created
    write(GEM)
    write('CHANGELOG.md' => '', '.github/workflows/ci.yml' => "name: CI - Gem\n",
          '.github/workflows/release.yml' => "name: Release - Gem\n")
    out, = readme_update

    assert_includes(out, "Created: README.md\nCreated: RubyGem/README.md\n")
    assert_equal(CREATED, read)
  end

  def test_directory_readmes_only_have_the_sections_that_apply
    write(GEM)
    readme_update

    assert_equal(['## 1. Environment', '## 2. Installation', '## 3. Execution', '## 4. Unit Test',
                  '## 5. Static Code Analysis', '## 6. Build'], read('RubyGem/README.md').scan(/^## .*/))
    assert_includes(read('RubyGem/README.md'), "- Ruby 4.1.0\n- Bundler 4.1.4\n")
    assert_includes(read('RubyGem/README.md'), '$ gem install ./neat-tool-1.2.0.gem')
  end

  def test_an_empty_repository_gets_placeholders
    out, = readme_update

    assert_includes(out, 'To fill in: README.md (3 TODO)')
    assert(read.start_with?("# neat-tool\n\n_TODO: describe what this repository does._\n\n## 1. Quickstart\n"))
  end

  def test_a_second_run_changes_nothing
    write(GEM)
    readme_update

    assert_equal("Every README is up to date.\n", readme_update.first.lines.first)
  end

  def test_only_facts_change_in_an_existing_readme
    write(GEM)
    write('RubyGem/README.md' => "## 1. Environment\n\n- Ruby 3.4.1\n- Docker 29\n\n## 2. My Build\n\nMine.\n" \
                                 "$ gem install ./neat-tool-0.9.0.gem\n")
    readme_update

    assert_equal("## 1. Environment\n\n- Ruby 4.1.0\n- Docker 29\n\n## 2. My Build\n\nMine.\n" \
                 "$ gem install ./neat-tool-1.2.0.gem\n", read('RubyGem/README.md'))
  end

  def test_a_placeholder_is_filled_once_the_answer_is_known
    readme_update
    write(GEM)
    readme_update

    assert_includes(read, "# neat-tool\n\nTidies things up.\n")
    assert_includes(read, "## 1. Quickstart\n\n```command\n$ gem install neat-tool\n")
  end

  def test_windows_line_endings_are_kept
    write(GEM)
    write('README.md' => "# neat\r\n\r\n$ ./neat-tool-0.9.0.gem\r\n")
    readme_update

    assert_equal("# neat\r\n\r\n$ ./neat-tool-1.2.0.gem\r\n", read)
  end

  def test_a_directory_below_a_documented_one_is_left_alone
    write('python/README.md' => "Exercises\n", 'python/one/requirements.txt' => "pytest\n")
    readme_update

    refute_path_exists(File.join(root, 'python/one/README.md'))
  end

  def test_check_changes_nothing
    write(GEM)
    out, _, status = readme_update('--check')

    assert_equal(1, status)
    assert_includes(out, 'Missing: README.md')
    refute_path_exists(File.join(root, 'README.md'))
  end

  def test_root_only
    write(GEM)
    readme_update('--root-only')

    refute_path_exists(File.join(root, 'RubyGem/README.md'))
  end

  def test_a_project_at_the_root_has_one_readme
    write('package.json' => '{"name":"app","scripts":{"dev":"vite","test":"vitest"}}', 'pnpm-lock.yaml' => '',
          '.node-version' => "26.1.0\n")
    readme_update

    assert_includes(read, "## 1. Environment\n\n- Node.js 26.1.0\n")
    assert_includes(read, '$ pnpm run dev')
    refute_includes(read, 'npm install app')
  end

  def test_a_removed_badge_is_reported
    write('README.md' => '[![Actions Status: Gone](https://github.com/me/neat-tool/workflows/Gone/badge.svg)]' \
                         "(https://example.invalid)\n")

    assert_includes(readme_update.first, 'Note: README.md: removed the badge of `Gone`, which no longer exists')
  end
end
