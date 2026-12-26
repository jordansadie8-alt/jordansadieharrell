import fs from "node:fs"
import path from "node:path"
import { FilePath, slugifyFilePath } from "../../util/path"

// Build-time helpers shared by the landing map and the library.
let assetMap: Map<string, string> | null = null

const IMG = /\.(png|jpe?g|webp|avif|gif)$/i

export function assets(contentDir: string): Map<string, string> {
  if (assetMap) return assetMap
  assetMap = new Map()
  const walk = (dir: string) => {
    for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
      if (d.name.startsWith(".")) continue
      const p = path.join(dir, d.name)
      if (d.isDirectory()) walk(p)
      else {
        const rel = path.relative(contentDir, p).split(path.sep).join("/")
        assetMap!.set(d.name, slugifyFilePath(rel as FilePath))
      }
    }
  }
  walk(contentDir)
  return assetMap
}

/** first image a note shows, as a site path (no leading slash) */
export function firstImage(
  contentDir: string,
  filePath: string | undefined,
  fm: any,
): string | undefined {
  const map = assets(contentDir)
  const pick = (name: string) => {
    const base = path.basename(name.split("|")[0].trim())
    return IMG.test(base) ? map.get(base) : undefined
  }
  if (fm?.cover) {
    const c = String(fm.cover).replace(/^!?\[\[|\]\]$/g, "")
    if (/^https?:/.test(c)) return c
    const hit = pick(c)
    if (hit) return hit
  }
  if (!filePath || !fs.existsSync(filePath)) return undefined
  const src = fs.readFileSync(filePath, "utf8")
  // prefer a picture kept in the vault; a hot-linked one can vanish
  let remote: string | undefined
  for (const m of src.matchAll(/!\[\[([^\]]+)\]\]|!\[[^\]]*\]\(([^)]+)\)/g)) {
    const raw = m[1] ?? decodeURI(m[2] ?? "")
    if (/^https?:/.test(raw)) {
      if (!remote && IMG.test(raw)) remote = raw
      continue
    }
    const hit = pick(raw)
    if (hit) return hit
  }
  return remote
}

export function imageList(contentDir: string, folder: string): string[] {
  const map = assets(contentDir)
  return [...map.entries()]
    .filter(([name, slug]) => IMG.test(name) && slug.startsWith(folder))
    .map(([, slug]) => slug)
    .sort()
}

export const asList = (v: unknown): string[] =>
  v == null || v === "" ? [] : Array.isArray(v) ? v.map(String) : [String(v)]
