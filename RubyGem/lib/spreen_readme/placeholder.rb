# frozen_string_literal: true
# rbs_inline: enabled

module SpreenReadme
  # Stands in for what the repository does not say about itself.
  module Placeholder
    START = '_TODO: '
    STOP  = /_(?=\s|\z)/

    module_function

    # @rbs what: String
    # @rbs return: String
    def for(what)
      "#{START}#{what}_"
    end

    # @rbs text: String
    # @rbs return: Array[String]
    def list(text)
      split(text).last
    end

    # Whether the text holds nothing but placeholders.
    # @rbs text: String
    # @rbs return: bool
    def only?(text)
      split(text).first.strip.empty?
    end

    # The text around the placeholders, and the placeholders. A placeholder
    # ends on the line it starts on.
    # @rbs text: String
    # @rbs return: [String, Array[String]]
    def split(text)
      rest  = +''
      found = [] #: Array[String]
      text.each_line do |line|
        position = 0
        while (start = line.index(START, position)) && (stop = line.index(STOP, start + START.length))
          rest << line[position...start].to_s
          found << line[start..stop].to_s
          position = stop + 1
        end
        rest << line[position..].to_s
      end
      [rest, found]
    end
  end
end
