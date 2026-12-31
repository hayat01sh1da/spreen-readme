# frozen_string_literal: true
# rbs_inline: enabled

module SpreenReadme
  module Ecosystem
    # Gems and other Ruby projects.
    class Ruby < Base
      MANIFEST = /\A(?:Gemfile|[^.].*\.gemspec)\z/

      # @rbs return: String
      def language = 'Ruby'

      # @rbs return: Array[String]
      def environment
        ruby    = pinned('.ruby-version')
        ruby    = field('required_ruby_version') if ruby.empty?
        bundler = read('Gemfile.lock')[/^BUNDLED WITH\n\s+(\S+)/, 1]
        [version_line('Ruby', ruby), bundler && "- Bundler #{bundler}"].compact
      end

      # @rbs return: String
      def kind = 'RubyGems gem'

      # @rbs return: String
      def package = field('name')

      # @rbs return: String
      def description = field('summary')

      # @rbs return: Array[String]
      def commands
        listed = gemspec[/\.executables\s*=\s*(?:%w)?\[([^\]]*)\]/, 1]
        return listed.scan(/[\w.-]+/).flatten.map(&:to_s) if listed

        package.empty? ? [] : files(%r{\Aexe/[^/]+\z}).map { |file| File.basename(file) }
      end

      # @rbs return: Array[String]
      def install = package.empty? ? [] : ["gem install #{package}"]

      # @rbs return: Array[String]
      def setup
        checksums = read('Gemfile.lock').match?(/^CHECKSUMS$/)
        ['bundle install', checksums ? 'bundle lock --add-checksums' : nil].compact
      end

      # @rbs return: Array[String]
      def run = rails? ? ['bin/rails server'] : super

      # @rbs return: Array[String]
      def test
        return ['bundle exec rspec'] if gem?('rspec') || gem?('rspec-rails')
        return ['bin/rails test'] if rails?

        read('Rakefile').match?(/TestTask|:test\b/) ? ['bundle exec rake'] : []
      end

      # @rbs return: Array[String]
      def lint = gem?('rubocop') ? ['bundle exec rubocop'] : []

      # @rbs return: Array[String]
      def types
        return [] unless file?('Steepfile')

        generated = files(%r{\Asig/generated/}).any?
        [generated ? 'bundle exec rbs-inline --output sig/generated/ .' : nil, 'bundle exec steep check'].compact
      end

      # @rbs return: Array[String]
      def build
        return [] if package.empty?

        ["gem build #{File.basename(gemspec_path)}", "gem install ./#{package}-#{version}.gem"]
      end

      # @rbs return: Array[[Regexp, String]]
      def artifacts
        return [] if package.empty? || version == 'X.Y.Z'

        [[/(?<![\w-])#{Regexp.escape(package)}-\d+(?:\.\w+)+\.gem\b/, "#{package}-#{version}.gem"]]
      end

      private

      # @rbs return: String
      def gemspec_path = files(%r{\A[^/]+\.gemspec\z}).first.to_s

      # @rbs return: String
      def gemspec = @gemspec ||= gemspec_path.empty? ? '' : read(gemspec_path)

      # @rbs name: String
      # @rbs return: String
      def field(name)
        match = gemspec.match(/\.#{name}\s*=\s*(['"])(.*?)\1/)
        match ? match[2].to_s : ''
      end

      # @rbs return: String
      def version
        given = field('version')
        return given unless given.empty?

        files(%r{\Alib/.*version\.rb\z}).filter_map { |file| read(file)[/VERSION\s*=\s*['"]([^'"]+)/, 1] }
                                        .first || 'X.Y.Z'
      end

      # @rbs return: bool
      def rails? = file?('bin/rails')

      # @rbs name: String
      # @rbs return: bool
      def gem?(name)
        declaration = /^\s*(?:gem|\w+\.add_\w*dependency)[\s(]+['"]#{Regexp.escape(name)}['"]/
        "#{read('Gemfile')}\n#{gemspec}".match?(declaration)
      end
    end
  end
end
