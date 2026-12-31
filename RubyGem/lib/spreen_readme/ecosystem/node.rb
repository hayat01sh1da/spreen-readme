# frozen_string_literal: true
# rbs_inline: enabled

require 'json'

module SpreenReadme
  module Ecosystem
    # npm packages and other Node.js projects, front-end frameworks included.
    class Node < Base
      MANIFEST = /\Apackage\.json\z/

      # @rbs return: String
      def language = 'Node.js'

      # @rbs return: Array[String]
      def environment
        node = pinned('.node-version', '.nvmrc')
        node = text(hash('engines')['node']) if node.empty?
        name, version = text(manifest['packageManager']).scan(/\A(\w+)@(\d[\w.]*)/).first
        [version_line('Node.js', node), version && "- #{name} #{version}"].compact
      end

      # @rbs return: String
      def kind = 'npm package'

      # @rbs return: String
      def package
        shipped = manifest.keys.intersect?(%w[bin exports files publishConfig])
        shipped && !manifest['private'] ? text(manifest['name']) : ''
      end

      # @rbs return: String
      def description = text(manifest['description'])

      # @rbs return: Array[String]
      def commands
        return [] if package.empty?

        bin = manifest['bin']
        return bin.keys if bin.is_a?(Hash)

        bin.is_a?(String) ? [package.split('/').last.to_s] : []
      end

      # @rbs return: Array[String]
      def install = package.empty? ? [] : ["npm install #{package}"]

      # @rbs return: Array[String]
      def setup = ["#{manager} install"]

      # @rbs return: Array[String]
      def run
        started = script('dev', 'start', 'serve')
        started.empty? ? super : started
      end

      # @rbs return: Array[String]
      def test = script('test')

      # @rbs return: Array[String]
      def lint = script('lint')

      # @rbs return: Array[String]
      def types = script('typecheck', 'type-check', 'check-types')

      # @rbs return: Array[String]
      def build = script('build')

      private

      # @rbs return: Hash[String, untyped]
      def manifest
        @manifest ||= begin
          parsed = JSON.parse(read('package.json'))
          parsed.is_a?(Hash) ? parsed : {}
        rescue JSON::ParserError
          {}
        end
      end

      # @rbs name: String
      # @rbs return: Hash[String, untyped]
      def hash(name)
        value = manifest[name]
        value.is_a?(Hash) ? value : {}
      end

      # @rbs value: untyped
      # @rbs return: String
      def text(value) = value.is_a?(String) ? value : ''

      # @rbs return: String
      def manager
        return 'pnpm' if file?('pnpm-lock.yaml')

        file?('yarn.lock') ? 'yarn' : 'npm'
      end

      # @rbs *names: String
      # @rbs return: Array[String]
      def script(*names)
        name = names.find { |candidate| hash('scripts').key?(candidate) }
        name ? ["#{manager} run #{name}"] : []
      end
    end
  end
end
