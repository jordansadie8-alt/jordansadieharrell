import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { firstImage, imageList } from "./garden/assets"
// @ts-ignore
import script from "./scripts/landing.inline"

type Hub = {
  id: string
  label: string
  href: string
  parent?: string
  match: (slug: string) => boolean
}

const LIB = "Library-(Research-Inspiration)/"
// The big dots. Library opens out into its five shelves.
const HUBS: Hub[] = [
  { id: "library", label: "Library", href: "Library", match: (s) => s.startsWith(LIB + "People/") },
  {
    id: "books",
    label: "Books",
    href: "Library#books",
    parent: "library",
    match: (s) => s.startsWith(LIB + "Literature/"),
  },
  {
    id: "essays",
    label: "Essays",
    href: "Library#essays",
    parent: "library",
    match: (s) => s.startsWith(LIB + "Articles-and-Studies/"),
  },
  {
    id: "film",
    label: "Film",
    href: "Library#film",
    parent: "library",
    match: (s) => s.startsWith(LIB + "Film/"),
  },
  {
    id: "music",
    label: "Music",
    href: "Library#music",
    parent: "library",
    match: (s) => s.startsWith(LIB + "Music/"),
  },
  {
    id: "art",
    label: "Art",
    href: "Library#art",
    parent: "library",
    match: (s) => s === "Visual-Art" || s === "Artifacts",
  },
  {
    id: "dictionary",
    label: "Dictionary",
    href: "Dictionary/",
    match: (s) => s.startsWith("Dictionary/"),
  },
  { id: "writing", label: "Writing", href: "Writing/", match: (s) => s.startsWith("Writing/") },
  {
    id: "theories",
    label: "Theories",
    href: "Theories",
    match: (s) => s === "Theories" || s.startsWith("Frameworks/"),
  },
  { id: "about", label: "About", href: "Contact", match: (s) => s === "Contact" },
]

const Landing: QuartzComponent = ({ allFiles, ctx }: QuartzComponentProps) => {
  const dir = ctx.argv.directory
  const nodes: any[] = HUBS.map((h) => ({
    id: h.id,
    label: h.label,
    href: h.href,
    kind: "hub",
    sub: !!h.parent,
  }))
  const links: any[] = HUBS.filter((h) => h.parent).map((h) => ({
    source: h.parent,
    target: h.id,
    hub: true,
    trunk: true,
  }))
  const slugToId = new Map<string, string>()
  const hubPages = new Set(HUBS.map((h) => h.href.replace(/[#/].*$/, "")))
  for (const f of allFiles) {
    const slug = f.slug!
    if (slug === "index" || slug.startsWith("tags/") || slug.endsWith("/index")) continue
    const id = "n:" + slug
    // every unwritten page is a small pale dot: the map shows what is still to grow
    if (slug.startsWith("Seeds/")) {
      slugToId.set(slug, id)
      nodes.push({ id, label: f.frontmatter?.title ?? slug, href: slug, kind: "seed" })
      continue
    }
    const hub = HUBS.find((h) => h.match(slug))
    if (!hub) continue
    if (hubPages.has(slug) && slug !== "Visual-Art" && slug !== "Artifacts") continue
    const img = firstImage(dir, f.filePath, f.frontmatter)
    slugToId.set(slug, id)
    nodes.push({
      id,
      label: f.frontmatter?.title ?? slug,
      href: slug,
      kind: img ? "img" : "dot",
      img,
      hub: hub.id,
    })
    links.push({ source: hub.id, target: id, hub: true })
  }
  // a channel of loose images around Art
  for (const img of imageList(dir, "98_Public_Assets/").slice(0, 36)) {
    const id = "i:" + img
    nodes.push({
      id,
      label: "Artifacts",
      href: "Artifacts",
      kind: "img",
      img,
      hub: "art",
      loose: true,
    })
    links.push({ source: "art", target: id, hub: true })
  }
  // real links between notes, and from notes to the seeds they name
  const seen = new Set<string>()
  for (const f of allFiles) {
    const a = slugToId.get(f.slug!)
    if (!a) continue
    for (const l of f.links ?? []) {
      const b = slugToId.get(l) ?? slugToId.get(l + "/index")
      if (!b || b === a) continue
      const key = a < b ? a + "|" + b : b + "|" + a
      if (seen.has(key)) continue
      seen.add(key)
      links.push({ source: a, target: b, seed: b.startsWith("n:Seeds/") })
    }
  }
  return (
    <section class="landing" data-graph={JSON.stringify({ nodes, links })}>
      <div class="landing-head">
        <h1>Jordan Sadie Harrell</h1>
        <p>A living wiki of the books, films, music, images, and ideas that formed me.</p>
      </div>
      <div
        class="landing-stage"
        data-hint="Scroll to zoom in, drag to move, click a dot to go in"
      ></div>
      <div class="landing-foot">
        <a class="surprise-me" href="#" data-hint="Takes you somewhere random">
          I want to learn something new
        </a>
      </div>
    </section>
  )
}

Landing.afterDOMLoaded = script
export default (() => Landing) satisfies QuartzComponentConstructor
