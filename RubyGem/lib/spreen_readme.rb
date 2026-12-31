# frozen_string_literal: true
# rbs_inline: enabled

require_relative 'spreen_readme/version'
require_relative 'spreen_readme/error'
require_relative 'spreen_readme/placeholder'
require_relative 'spreen_readme/repository'
require_relative 'spreen_readme/ecosystem/base'
require_relative 'spreen_readme/ecosystem/ruby'
require_relative 'spreen_readme/ecosystem/python'
require_relative 'spreen_readme/ecosystem/node'
require_relative 'spreen_readme/project'
require_relative 'spreen_readme/action'
require_relative 'spreen_readme/badges'
require_relative 'spreen_readme/content'
require_relative 'spreen_readme/document'
require_relative 'spreen_readme/template'
require_relative 'spreen_readme/merger'
require_relative 'spreen_readme/application'
require_relative 'spreen_readme/cli'

# Spreens your README — the falcon's stoop, then the preen: creates README.md
# from the repository it documents and keeps it up to date.
module SpreenReadme
end
