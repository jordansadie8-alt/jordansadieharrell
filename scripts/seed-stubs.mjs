// Turns every unresolved [[wikilink]] into a "seed" page so no link is ever a dead end.
// Seeds live in content/Seeds, are rebuilt on every deploy, and are never committed.
// When you write a real note with the same name, its seed simply stops being generated.
import fs from "node:fs"
import path from "node:path"

const CONTENT = path.resolve("content")
const SEEDS = path.join(CONTENT, "Seeds")
fs.rmSync(SEEDS, { recursive: true, force: true })

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    if (d.name.startsWith(".")) return []
    const p = path.join(dir, d.name)
    return d.isDirectory() ? walk(p) : [p]
  })

const files = walk(CONTENT)
// templates and private notes are never published, so their links plant no seeds
const SKIP = [path.join(CONTENT, "templates") + path.sep, path.join(CONTENT, "private") + path.sep]
const notes = files.filter((f) => f.endsWith(".md") && !SKIP.some((d) => f.startsWith(d)))
// keep in step with quartz/plugins/transformers/dashes.ts
const stripDashes = (t) =>
  t
    .replace(/(\d)\s*[\u2013\u2014]\s*(\d)/g, "$1-$2")
    .replace(/^([ \t>*_-]*?)[\u2013\u2014]\s*/gm, "$1")
    .replace(/\s*[\u2013\u2014]+\s*/g, ", ")
    .replace(/,\s*([,.;:!?])/g, "$1")

const known = new Set()
for (const f of files) {
  known.add(stripDashes(path.basename(f)).toLowerCase())
  known.add(stripDashes(path.basename(f, ".md")).toLowerCase())
}

const links = new Map()
for (const f of notes) {
  const src = stripDashes(fs.readFileSync(f, "utf8"))
  // aliases count as existing pages (Quartz emits redirects for them)
  const fm = src.match(/^---\n([\s\S]*?)\n---/)
  if (fm) {
    const block = fm[1].match(/^aliases:\s*\n((?:\s+-.*\n?)+)/m)
    if (block)
      for (const line of block[1].split("\n")) {
        const a = line
          .replace(/^\s*-\s*/, "")
          .replace(/^["']|["']$/g, "")
          .trim()
        if (a) known.add(a.toLowerCase())
      }
  }
  for (const m of src.matchAll(/(!?)\[\[([^\]|#^]+)/g)) {
    if (m[1]) continue // embeds are files, not notes
    const target = path.basename(m[2].trim()).replace(/\.md$/, "")
    if (!target || /\.[a-z0-9]{2,5}$/i.test(target)) continue
    if (known.has(target.toLowerCase())) continue
    const key = target.toLowerCase()
    if (!links.has(key)) links.set(key, target)
  }
}

fs.mkdirSync(SEEDS, { recursive: true })
for (const name of links.values()) {
  const safe = name.replace(/[\\/:*?"<>|]/g, " ").trim()
  const body = `---
title: "${name.replace(/"/g, '\\"')}"
type: seed
status: seed
modified: ${new Date().toISOString().slice(0, 10)}
---

> [!seed] A seed, not yet a page
> **${name}** is named in other notes but has not been written yet. Follow the links below to see where it grows from.
`
  fs.writeFileSync(path.join(SEEDS, `${safe}.md`), body)
}
console.log(`seed-stubs: ${links.size} seed pages generated`)
