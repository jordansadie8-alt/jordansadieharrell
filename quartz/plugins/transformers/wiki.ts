import { QuartzTransformerPlugin } from "../types"
import { Root as HtmlRoot, Element, ElementContent } from "hast"
import { visit } from "unist-util-visit"
import { toString } from "hast-util-to-string"
import { h } from "hastscript"
import path from "node:path"
import { firstImage } from "../../components/garden/assets"
import { pathToRoot, FullSlug } from "../../util/path"

/**
 * Classic encyclopedia furniture, built from each note's own frontmatter and headings:
 *   1. an infobox (title, picture, facts) floated at the top right of the article
 *   2. a numbered Contents box before the first section
 * Nothing in the notes has to change. Add `infobox: false` to a note to opt out.
 */

const asList = (v: unknown): string[] =>
  v == null || v === ""
    ? []
    : (Array.isArray(v) ? v : [v])
        .map((x) =>
          String(x)
            .replace(/\[\[([^\]|]+)\|?([^\]]*)\]\]/g, (_m, a, b) => b || a)
            .trim(),
        )
        .filter(Boolean)

// frontmatter key, label shown in the box
const ROWS: [string, string][] = [
  ["author", "Author"],
  ["artist", "Artist"],
  ["director", "Directed by"],
  ["starring", "Starring"],
  ["cinematographer", "Cinematography"],
  ["composer", "Music by"],
  ["studio/production", "Production"],
  ["album", "Album"],
  ["label", "Label"],
  ["publication", "Published in"],
  ["publisher", "Publisher"],
  ["year", "Year"],
  ["country", "Country"],
  ["language", "Language"],
  ["runtime", "Running time"],
  ["genre", "Genre"],
  ["medium", "Medium"],
  ["topic", "Topic"],
  ["domain", "Field"],
  ["aliases", "Also called"],
]

const STAGES: Record<string, string> = {
  seed: "Seed",
  seedling: "Seedling",
  budding: "Budding",
  evergreen: "Evergreen",
}

function kindOf(fm: Record<string, unknown>): string {
  const type = String(fm.type ?? "").toLowerCase()
  const format = String(fm.format ?? "").toLowerCase()
  if (format === "movie" || format === "film") return "Film"
  if (["album", "song", "music", "track"].includes(format)) return "Music"
  if (format === "book") return "Book"
  if (format === "essay" || format === "article" || format === "study") return "Essay"
  if (format === "art" || format === "artwork") return "Art"
  if (type === "term") return "Dictionary term"
  if (type === "profile" || type === "person") return "Person"
  if (type === "framework") return "Framework"
  if (type === "writing" || type === "manuscript") return "Essay"
  return ""
}

const INFOBOX_TYPES = new Set([
  "resource",
  "term",
  "profile",
  "person",
  "framework",
  "writing",
  "manuscript",
])
// only these borrow the first picture in the note; diagrams in essays stay where they are
const IMAGE_TYPES = new Set(["resource", "term", "profile", "person"])

export const Wiki: QuartzTransformerPlugin = () => ({
  name: "Wiki",
  htmlPlugins(ctx) {
    return [
      () => (tree: HtmlRoot, file) => {
        const fm = (file.data.frontmatter ?? {}) as Record<string, unknown>
        const slug = file.data.slug as FullSlug | undefined
        if (!slug || slug === "index") return
        const title = String(fm.title ?? "")
        const type = String(fm.type ?? "").toLowerCase()

        // a leading "# Title" repeats the page title; the page already prints it
        const firstEl = tree.children.find((c) => c.type === "element") as Element | undefined
        if (
          firstEl?.tagName === "h1" &&
          toString(firstEl).trim().toLowerCase() === title.trim().toLowerCase()
        ) {
          tree.children.splice(tree.children.indexOf(firstEl), 1)
        }

        // ---------- infobox ----------
        if (INFOBOX_TYPES.has(type) && fm.infobox !== false && fm.infobox !== "false") {
          const rows: Element[] = []
          for (const [key, label] of ROWS) {
            const vals = asList(fm[key])
            if (vals.length === 0) continue
            rows.push(h("tr", [h("th", { scope: "row" }, label), h("td", vals.join(", "))]))
          }
          const stage = STAGES[String(fm.status ?? "").toLowerCase()]
          if (stage) rows.push(h("tr", [h("th", { scope: "row" }, "Stage"), h("td", stage)]))

          let img: string | undefined
          const useBodyImage = IMAGE_TYPES.has(type)
          const found = firstImage(
            ctx.argv.directory,
            useBodyImage ? (file.data.filePath as string | undefined) : undefined,
            fm,
          )
          if (found) {
            img = /^https?:/.test(found) ? found : `${pathToRoot(slug)}/${found}`
            // lift that picture out of the text so it is not shown twice
            if (!/^https?:/.test(found)) {
              const base = path.basename(found)
              let done = false
              visit(tree, "element", (node: Element, index, parent) => {
                if (done || node.tagName !== "img" || index == null || !parent) return
                const src = decodeURI(String(node.properties?.src ?? ""))
                if (path.basename(src) !== base) return
                ;(parent as Element).children.splice(index, 1)
                done = true
                return index
              })
            }
          }

          if (rows.length > 0 || img) {
            const kind = kindOf(fm)
            const box = h("aside", { class: "infobox", "aria-label": "Summary" }, [
              h("div", { class: "infobox-title" }, title),
              ...(kind ? [h("div", { class: "infobox-kind" }, kind)] : []),
              ...(img
                ? [
                    h(
                      "a",
                      { class: "infobox-image", href: img, target: "_blank", rel: "noopener" },
                      [h("img", { src: img, alt: title, loading: "lazy" })],
                    ),
                  ]
                : []),
              ...(rows.length > 0 ? [h("table", [h("tbody", rows)])] : []),
            ])
            tree.children.unshift(box as ElementContent)
          }
        }

        // ---------- contents box ----------
        if (fm.enableToc === false) return
        type Head = { depth: number; text: string; id: string }
        const all: (Head & { node: Element; parent: Element | HtmlRoot })[] = []
        visit(tree, "element", (node: Element, _i, parent) => {
          const m = /^h([1-4])$/.exec(node.tagName)
          if (!m || !parent) return
          const id = String(node.properties?.id ?? "")
          if (!id) return
          all.push({
            depth: Number(m[1]),
            text: toString(node).trim(),
            id,
            node,
            parent: parent as Element | HtmlRoot,
          })
        })
        if (all.length < 3) return
        // sections are whatever heading level the note uses most broadly, plus one level below
        const top = Math.min(...all.map((x) => x.depth))
        const heads = all.filter((x) => x.depth <= top + 1)
        const firstH2 = { parent: all[0].parent, node: all[0].node }

        const items: Element[] = []
        let n = 0
        let m = 0
        let sub: Element | null = null
        for (const hd of heads) {
          const link = (num: string) =>
            h("a", { href: `#${hd.id}` }, [
              h("span", { class: "tocnumber" }, num),
              " ",
              h("span", { class: "toctext" }, hd.text),
            ])
          if (hd.depth === top || sub === null) {
            n++
            m = 0
            sub = h("ol")
            items.push(h("li", [link(String(n)), sub]))
          } else {
            m++
            sub.children.push(h("li", [link(`${n}.${m}`)]))
          }
        }
        // drop empty nested lists
        for (const li of items) {
          const last = li.children[li.children.length - 1] as Element
          if (last.tagName === "ol" && last.children.length === 0) li.children.pop()
        }
        const toc = h("nav", { class: "wiki-toc", "aria-label": "Contents" }, [
          h("details", { open: true }, [h("summary", "Contents"), h("ol", items)]),
        ])
        const kids = firstH2.parent.children as ElementContent[]
        kids.splice(kids.indexOf(firstH2.node), 0, toc as ElementContent)
      },
    ]
  },
})
