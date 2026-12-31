## 1. Environment

- Ruby 3.4.0
- Gemfile 4.1.0.beta1
- Bundler 4.1.0.beta1

## 2. Installation

```command
$ gem install spreen-readme
```

Requires Ruby 3.4+.

For development, install the dependencies via Gemfile and Bundler:

```command
$ bundle install
$ bundle lock --add-checksums
```

## 3. Execution

```command
$ readme-update --path path/to/your-repo
Created: README.md
Updated: RubyGem/README.md
To fill in: README.md (3 TODO)
```

|Option |Description |
|:-|:-|
|`--path DIR` |Repository to update (default: `.`) |
|`--template PATH` |Template of the README at the root |
|`--directory-template PATH` |Template of the READMEs of the language directories |
|`--root-only` |Leave the READMEs of the language directories alone |
|`--check` |Change nothing; exit with 1 when a README is missing or out of date |

As a library:

```ruby
require 'spreen_readme' # or require 'spreen-readme'

application = SpreenReadme::Application.run(path: '.')
application.created      # => ["README.md"]
application.updated      # => ["RubyGem/README.md"]
application.placeholders # => {"README.md" => 3}
```

## 4. Unit Test

```command
$ bundle exec rake
```

## 5. Static Code Analysis

```command
$ bundle exec rubocop
```

## 6. Type Checks

```command
$ bundle exec rbs-inline --output sig/generated/ .
$ bundle exec steep check
```

## 7. Build & Release

```command
$ gem build spreen-readme.gemspec
$ gem install ./spreen-readme-0.1.0.gem
```

Releases are tagged `ruby-vX.Y.Z`; update [CHANGELOG.md](../CHANGELOG.md) with every release.
