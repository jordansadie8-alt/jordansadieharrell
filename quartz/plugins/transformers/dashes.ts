import { QuartzTransformerPlugin } from "../types"

/**
 * House style: no em dashes or en dashes anywhere in site copy.
 * Rewrites them at build time so notes can be written freely in Obsidian.
 */
export function stripDashes(src: string): string {
  return (
    src
      // number ranges like 2010–2018 become 2010-2018
      .replace(/(\d)\s*[–—]\s*(\d)/g, "$1-$2")
      // a dash that opens a line (quote attributions, list leads) is dropped
      .replace(/^([ \t>*_-]*?)[–—]\s*/gm, "$1")
      // spaced or unspaced dashes inside a sentence become a comma
      .replace(/\s*[–—]+\s*/g, ", ")
      // tidy any doubled punctuation the rewrite created
      .replace(/,\s*([,.;:!?])/g, "$1")
  )
}

export const NoDashes: QuartzTransformerPlugin = () => ({
  name: "NoDashes",
  textTransform(_ctx, src) {
    return stripDashes(src.toString())
  },
})
