# frozen_string_literal: true
# rbs_inline: enabled

module SpreenReadme
  # The values of the template variables. An empty value means that the part
  # does not apply; a missing one is a placeholder.
  class Content
    # @rbs repository: Repository
    # @rbs projects: Array[Project]
    # @rbs return: void
    def initialize(repository:, projects:)
      @repository = repository
      @projects   = projects
    end

    # @rbs return: Hash[String, String]
    def root
      own = projects.find(&:root?)
      common.merge(
        'badges' => Badges.new(repository).lines.join,
        'packages' => packages, 'quickstart' => quickstart, 'commands' => commands,
        'action' => Action.new(repository).section, 'development' => development,
        **(own ? project(own) : {})
      )
    end

    # @rbs project: Project
    # @rbs return: Hash[String, String]
    def directory(project)
      common.merge(project(project))
    end

    private

    attr_reader :repository #: Repository
    attr_reader :projects #: Array[Project]

    # @rbs return: Hash[String, String]
    def common
      description = projects.map(&:description).find { |text| !text.empty? }
      {
        'name' => repository.name,
        'repository' => repository.slug.empty? ? repository.name : repository.slug,
        'description' => description || Placeholder.for('describe what this repository does.')
      }
    end

    # @rbs project: Project
    # @rbs return: Hash[String, String]
    def project(project)
      all = project.ecosystems
      {
        'environment' => all.flat_map(&:environment).map { |line| "#{line}\n" }.join,
        'installation' => installation(project),
        'execution' => shell(all.flat_map(&:run), 'show how to run it.'),
        'test' => shell(all.flat_map(&:test), 'show how to run the tests.'),
        'lint' => shell(all.flat_map(&:lint)),
        'types' => shell(all.flat_map(&:types)),
        'build' => shell(all.flat_map(&:build))
      }
    end

    # @rbs project: Project
    # @rbs return: String
    def installation(project)
      setup = shell(project.ecosystems.flat_map(&:setup))
      users = project.ecosystems.flat_map(&:install)
      users.empty? ? setup : "#{shell(users)}\nFor development, install the dependencies:\n\n#{setup}"
    end

    # @rbs return: Array[Ecosystem::Base]
    def published = projects.flat_map(&:packages)

    # @rbs return: Array[String]
    def command_names = published.flat_map(&:commands).uniq

    # @rbs return: String
    def packages
      rows = published.map do |package|
        commands = package.commands.map { |command| "`#{command}`" }.join(', ')
        "|#{package.kind} `#{package.package}` |#{commands.empty? ? '-' : commands} |\n"
      end
      rows.empty? ? '' : "|Package |Command |\n|:-|:-|\n#{rows.join}"
    end

    # @rbs return: String
    def quickstart
      installs = published.flat_map(&:install)
      return Placeholder.for('show the shortest way to use this repository.') if installs.empty?

      install = shell(installs)
      command_names.empty? ? install : "#{install}\n#{shell(command_names.map { |name| "#{name} --help" })}"
    end

    # @rbs return: String
    def commands
      command_names.each_with_index.map do |name, index|
        "### 0-#{index + 1}. `#{name}`\n\n#{Placeholder.for("describe what `#{name}` does.")}\n"
      end.join("\n")
    end

    # @rbs return: String
    def development
      lines = projects.reject(&:root?).map do |project|
        path = "./#{project.directory}/"
        "- [#{project.directory}](#{path}README.md) — #{project.languages} sources under [#{path}](#{path})\n"
      end
      lines.unshift("- #{Placeholder.for('state the common environment, such as the operating system.')}\n")
      lines << "- Release notes live in [CHANGELOG.md](./CHANGELOG.md)\n" if repository.file?('CHANGELOG.md')
      lines.join
    end

    # @rbs commands: Array[String]
    # @rbs missing: String
    # @rbs return: String
    def shell(commands, missing = '')
      return missing.empty? ? '' : Placeholder.for(missing) if commands.empty?

      "```command\n#{commands.map { |command| "$ #{command}\n" }.join}```\n"
    end
  end
end
