# Lets a paper carry more than one discipline badge.
#
# The publication layout lives in the al_folio_core gem and draws one badge per
# entry, from the `abbr` field in papers.bib. When `abbr` lists several
# disciplines separated by commas (abbr = {Controls, ML}), the layout finds no
# single match in _data/venues.yml and prints one plain badge holding the whole
# list. This hook replaces that badge with one badge per discipline, each drawn
# the way the layout draws a single one, with its color from _data/venues.yml.

require "cgi"

module DisciplineBadges
  PLAIN = %r{<abbr class="badge rounded w-100">\s*([^<]*,[^<]*?)\s*</abbr>}

  def self.split(doc)
    return unless doc.output_ext == ".html" && doc.output.is_a?(String)
    return unless doc.output.include?('<abbr class="badge rounded w-100">')

    venues = doc.site.data["venues"] || {}
    doc.output = doc.output.gsub(PLAIN) do
      CGI.unescapeHTML(Regexp.last_match(1)).split(",").map(&:strip).reject(&:empty?).map do |name|
        color = venues.dig(name, "color")
        style = color ? %( style="background-color:#{CGI.escapeHTML(color)}") : ""
        %(<abbr class="badge rounded w-100"#{style}><div>#{CGI.escapeHTML(name)}</div></abbr>)
      end.join("\n")
    end
  end
end

Jekyll::Hooks.register [:pages, :documents], :post_render do |doc|
  DisciplineBadges.split(doc)
end
