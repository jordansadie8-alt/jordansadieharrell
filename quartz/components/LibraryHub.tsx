import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { firstImage, imageList, asList, assets } from "./garden/assets"
// @ts-ignore
import script from "./scripts/library.inline"
import { pathToRoot } from "../util/path"

const isPdf = (u: string) => /\.pdf($|[?#])/i.test(u)

// Which reader layout a work gets. Text reads best one page at a time;
// art, photo books, visual frameworks and scanned annotations read as two-page spreads.
export function readerMode(fm: any, kind: "book" | "essay" | "art"): "single" | "spread" {
  if (fm?.reader === "spread" || fm?.reader === "single") return fm.reader
  if (kind === "art") return "spread"
  const tags = asList(fm?.tags).join(" ").toLowerCase()
  if (/art|photograph|visual|comic|graphic/.test(tags) || fm?.format === "art book") return "spread"
  return "single"
}

const LibraryHub: QuartzComponent = ({ allFiles, ctx, fileData }: QuartzComponentProps) => {
  const dir = ctx.argv.directory
  const root = pathToRoot(fileData.slug!)
  const url = (s: string) => (/^https?:/.test(s) ? s : `${root}/${s}`)
  const files = allFiles.filter((f) => !f.slug!.startsWith("Seeds/"))
  const pdfOf = (fm: any) => {
    const s = String(fm?.pdf ?? fm?.source_link ?? "").trim()
    return isPdf(s) ? s : ""
  }
  const local = (s: string, _f: any) => {
    if (!s || /^https?:/.test(s)) return s
    const hit = assets(dir).get(s.split("/").pop()!)
    return hit ? url(hit) : ""
  }
  const scansOf = (f: any) =>
    asList(f.frontmatter?.scans)
      .map((s) => firstImage(dir, undefined, { cover: s }))
      .filter(Boolean)
      .map((s) => url(s!))

  const books = files
    .filter((f) => f.slug!.startsWith("Library-(Research-Inspiration)/Literature/"))
    .map((f) => {
      const fm: any = f.frontmatter ?? {}
      return {
        title: String(fm.title),
        author: asList(fm.author).join(", "),
        year: asList(fm.year).join(""),
        cover: firstImage(dir, f.filePath, fm),
        pdf: local(pdfOf(fm), f),
        href: url(f.slug!),
        mode: readerMode(fm, "book"),
        blurb: (f.description ?? "")
          .replace(String(fm.title), "")
          .replace(/^\s*Why I saved this\s*/i, "")
          .trim()
          .slice(0, 260),
        scans: scansOf(f),
      }
    })
    .sort((a, b) => a.title.localeCompare(b.title))

  const essays = files
    .filter(
      (f) =>
        (f.slug!.startsWith("Writing/") && f.slug !== "Writing/index") ||
        f.slug!.startsWith("Library-(Research-Inspiration)/Articles-and-Studies/"),
    )
    .map((f) => {
      const fm: any = f.frontmatter ?? {}
      const mine = f.slug!.startsWith("Writing/")
      const pdf = local(pdfOf(fm), f)
      return {
        title: String(fm.title),
        author: mine ? "Jordan Sadie Harrell" : asList(fm.author).join(", "),
        year: asList(fm.year).join(""),
        topic: String(fm.topic ?? asList(fm.tags)[0] ?? "Other"),
        pdf,
        href: url(f.slug!),
        mode: readerMode(fm, "essay"),
        mine,
        protected: fm.protected === true,
      }
    })
  const topics = [...new Set(essays.map((e) => e.topic))].sort()

  const media = (folder: string) =>
    files
      .filter(
        (f) =>
          f.slug!.startsWith(`Library-(Research-Inspiration)/${folder}/`) &&
          !f.slug!.endsWith("/index"),
      )
      .map((f) => {
        const fm: any = f.frontmatter ?? {}
        return {
          title: String(fm.title),
          by: asList(fm.director ?? fm.artist ?? fm.composer ?? fm.author).join(", "),
          year: asList(fm.year).join(""),
          cover: firstImage(dir, f.filePath, fm),
          href: url(f.slug!),
        }
      })
      .sort((a, b) => a.title.localeCompare(b.title))
  const films = media("Film")
  const music = media("Music")
  const artFile = files.find((f) => f.slug === "Visual-Art")
  const artImages = artFile ? [firstImage(dir, artFile.filePath, {})].filter(Boolean) : []
  const artifacts = imageList(dir, "98_Public_Assets/").map(url)

  return (
    <div class="library">
      <nav class="lib-tabs" role="tablist">
        <a href="#books" data-tab="books" class="active">
          Books <span>{books.length}</span>
        </a>
        <a href="#essays" data-tab="essays">
          Essays <span>{essays.length}</span>
        </a>
        <a href="#film" data-tab="film">
          Film <span>{films.length}</span>
        </a>
        <a href="#music" data-tab="music">
          Music <span>{music.length}</span>
        </a>
        <a href="#art" data-tab="art">
          Art <span>{artifacts.length + 1}</span>
        </a>
      </nav>

      <section class="lib-panel" data-panel="books">
        <p class="lib-note">Click a cover to lift it. Click it again to read.</p>
        <div class="shelf">
          {books.map((b, i) => (
            <button
              class="book"
              data-book={JSON.stringify(b)}
              data-hint={
                b.pdf
                  ? "Click to lift, click again to read"
                  : "Click to lift, click again for my notes"
              }
              style={`--i:${i}`}
            >
              {b.cover ? (
                <img src={url(b.cover)} alt={b.title} loading="lazy" />
              ) : (
                <span class={`type-cover v${i % 3}`}>
                  <b>{b.title}</b>
                  <i>{b.author}</i>
                </span>
              )}
            </button>
          ))}
        </div>
      </section>

      <section class="lib-panel" data-panel="essays" hidden>
        <p class="lib-note">Open a topic, then double-click a title to read it.</p>
        {topics.map((t) => (
          <details class="topic" open={topics.length < 4}>
            <summary>
              {t} <span>{essays.filter((e) => e.topic === t).length}</span>
            </summary>
            <ul>
              {essays
                .filter((e) => e.topic === t)
                .map((e) => (
                  <li class="essay" data-essay={JSON.stringify(e)} data-hint="Double-click to read">
                    <span class="e-title">{e.title}</span>
                    <span class="e-meta">
                      {e.mine ? "Mine" : e.author}
                      {e.year ? `, ${e.year}` : ""}
                      {e.pdf ? " · PDF" : ""}
                    </span>
                  </li>
                ))}
            </ul>
          </details>
        ))}
      </section>

      {(
        [
          ["film", films, "No films here yet. Each film that taught me something gets a page."],
          ["music", music, "No music here yet. Albums, songs, and scores will be shelved here."],
        ] as [string, typeof films, string][]
      ).map(([name, list, empty]) => (
        <section class="lib-panel" data-panel={name} hidden>
          {list.length === 0 ? (
            <p class="lib-note">{empty}</p>
          ) : (
            <div class={`posters ${name}`}>
              {list.map((f) => (
                <a href={f.href} class="poster">
                  {f.cover ? (
                    <img src={url(f.cover)} alt="" loading="lazy" />
                  ) : (
                    <span class="poster-blank">{f.title}</span>
                  )}
                  <span class="poster-title">{f.title}</span>
                  <span class="poster-meta">{[f.by, f.year].filter(Boolean).join(", ")}</span>
                </a>
              ))}
            </div>
          )}
        </section>
      ))}

      <section class="lib-panel" data-panel="art" hidden>
        <h3 class="lib-h">My work</h3>
        <a class="art-feature" href={url("Visual-Art")}>
          {artImages[0] && <img src={url(artImages[0]!)} alt="" />}
          <span>Visual Art: photography, sculpture, and mixed media</span>
        </a>
        <h3 class="lib-h">Visual references</h3>
        <div class="art-wall" data-images={JSON.stringify(artifacts)}>
          {artifacts.map((src, i) => (
            <img src={src} data-i={i} loading="lazy" alt="" data-hint="Click to view as a spread" />
          ))}
        </div>
      </section>
    </div>
  )
}

LibraryHub.afterDOMLoaded = script
export default (() => LibraryHub) satisfies QuartzComponentConstructor
