import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { firstImage, imageList } from "./garden/assets"
// @ts-ignore
import script from "./scripts/landing.inline"

type Hub = { id: string; label: string; href: string; match: (slug: string) => boolean }

const HUBS: Hub[] = [
  { id: "library", label: "Library", href: "Library", match: (s) => s.startsWith("Library") },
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
  { id: "art", label: "Visual Art", href: "Visual-Art", match: (s) => s === "Visual-Art" },
  { id: "artifacts", label: "Artifacts", href: "Artifacts", match: (s) => s === "Artifacts" },
  { id: "contact", label: "Contact", href: "Contact", match: (s) => s === "Contact" },
]

const Landing: QuartzComponent = ({ allFiles, ctx }: QuartzComponentProps) => {
  const dir = ctx.argv.directory
  const nodes: any[] = HUBS.map((h) => ({ id: h.id, label: h.label, href: h.href, kind: "hub" }))
  const links: any[] = []
  const slugToId = new Map<string, string>()
  for (const f of allFiles) {
    const slug = f.slug!
    if (slug === "index" || slug.startsWith("Seeds/") || slug.startsWith("tags/")) continue
    const hub = HUBS.find((h) => h.match(slug))
    if (!hub) continue
    if (slug === hub.href.replace(/\/$/, "") || slug === hub.href + "index") continue
    const img = firstImage(dir, f.filePath, f.frontmatter)
    const id = "n:" + slug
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
  // a channel of loose images around Artifacts
  for (const img of imageList(dir, "98_Public_Assets/").slice(0, 36)) {
    const id = "i:" + img
    nodes.push({
      id,
      label: "Artifacts",
      href: "Artifacts",
      kind: "img",
      img,
      hub: "artifacts",
      loose: true,
    })
    links.push({ source: "artifacts", target: id, hub: true })
  }
  // real links between notes
  for (const f of allFiles) {
    const a = slugToId.get(f.slug!)
    if (!a) continue
    for (const l of f.links ?? []) {
      const b = slugToId.get(l) ?? slugToId.get(l + "/index")
      if (b && b !== a) links.push({ source: a, target: b })
    }
  }
  return (
    <section class="landing" data-graph={JSON.stringify({ nodes, links })}>
      <div class="landing-head">
        <h1>Jordan Sadie Harrell</h1>
        <p>A living wiki of the books, films, images, and ideas that formed me.</p>
      </div>
      <div class="landing-stage" data-hint="Drag the dots, or click one to go in"></div>
      <div class="landing-foot">
        <a class="surprise-me" href="#" data-hint="Takes you somewhere random">
          surprise me
        </a>
      </div>
    </section>
  )
}

Landing.afterDOMLoaded = script
export default (() => Landing) satisfies QuartzComponentConstructor
