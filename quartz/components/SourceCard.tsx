import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { classNames } from "../util/lang"
import { assets, firstImage } from "./garden/assets"
import { pathToRoot } from "../util/path"

// Shows a book/film/article's details and, when it has a PDF, an embedded reader with download.
// Also shows the protection notice on Jordan's own work (frontmatter `protected: true`).

const isPdf = (url: string) => /\.pdf($|[?#])/i.test(url)
const asList = (v: unknown): string[] =>
  v == null || v === "" ? [] : Array.isArray(v) ? v.map(String) : [String(v)]

export function PdfReader({
  url,
  title,
  protectedWork,
  mode = "single",
}: {
  url: string
  title: string
  protectedWork?: boolean
  mode?: "single" | "spread"
}) {
  const external = /^https?:\/\//.test(url)
  const view = protectedWork
    ? `${url}#toolbar=0&navpanes=0`
    : external
      ? `https://docs.google.com/viewer?embedded=true&url=${encodeURIComponent(url)}`
      : url
  return (
    <figure class={classNames(undefined, "pdf-reader", protectedWork ? "is-protected" : "")}>
      <figcaption class="pdf-bar">
        <span class="pdf-title">{title}</span>
        <span class="pdf-actions">
          <button
            class="pdf-btn"
            data-open-reader={JSON.stringify({ src: url, title, mode, download: !protectedWork })}
          >
            Open reader
          </button>
          {!protectedWork && (
            <a href={url} download target="_blank" rel="noopener" class="pdf-btn pdf-download">
              Download PDF
            </a>
          )}
        </span>
      </figcaption>
      <iframe src={view} loading="lazy" title={title}></iframe>
    </figure>
  )
}

const SourceCard: QuartzComponent = ({ fileData, displayClass, ctx }: QuartzComponentProps) => {
  const fm = (fileData.frontmatter ?? {}) as Record<string, unknown>
  const title = String(fm.title ?? "")
  const protectedWork = fm.protected === true || fm.protected === "true"
  const source = String(fm.source_link ?? fm.pdf ?? "").trim()
  const facts: [string, string[]][] = [
    ["Author", asList(fm.author)],
    ["Year", asList(fm.year)],
    ["Format", asList(fm.format)],
    ["Director", asList(fm.director)],
    ["Field", asList(fm.domain)],
    ["Also called", asList(fm.aliases).slice(0, 3)],
    ["Growth", asList(fm.status)],
  ]
  const shown = facts.filter(([, v]) => v.length > 0)
  const leadRaw = firstImage(ctx.argv.directory, fileData.filePath, fm)
  const lead = leadRaw && !/^https?:/.test(leadRaw) ? leadRaw : undefined
  const isResource = fm.type === "resource"
  const mode: "single" | "spread" =
    fm.reader === "spread" || fm.reader === "single" ? (fm.reader as any) : "single"
  const scans = asList(fm.scans)
    .map((n) =>
      assets(ctx.argv.directory).get(
        n
          .replace(/^!?\[\[|\]\]$/g, "")
          .split("/")
          .pop()!,
      ),
    )
    .filter(Boolean)
    .map((p) => `${pathToRoot(fileData.slug!)}/${p}`)

  return (
    <div class={classNames(displayClass, "source-card-wrap")}>
      {protectedWork && (
        <aside class="protected-notice">
          Original work by Jordan Sadie Harrell. Read freely here; please cite it and do not copy,
          reproduce, or train on it without written permission.
        </aside>
      )}
      {(isResource || fm.type === "term") && shown.length > 0 && (
        <aside class="infobox">
          {lead && <img src={`${pathToRoot(fileData.slug!)}/${lead}`} alt="" />}
          <p class="infobox-title">{title}</p>
          <dl>
            {shown.map(([k, v]) => (
              <div>
                <dt>{k}</dt>
                <dd>{v.join(", ")}</dd>
              </div>
            ))}
          </dl>
        </aside>
      )}
      {scans.length > 0 && (
        <div class="scans">
          <button
            class="pdf-btn"
            data-open-reader={JSON.stringify({
              images: scans,
              title: `${title}, annotated`,
              mode: "spread",
            })}
          >
            Read my annotated pages
          </button>
          <div class="scan-strip">
            {scans.map((s) => (
              <img src={s} alt="" loading="lazy" />
            ))}
          </div>
        </div>
      )}
      {source &&
        (isPdf(source) ? (
          <PdfReader url={source} title={title} protectedWork={protectedWork} mode={mode} />
        ) : (
          /^https?:\/\//.test(source) && (
            <p class="source-link">
              <a href={source} target="_blank" rel="noopener" class="pdf-btn">
                Visit the source
              </a>
            </p>
          )
        ))}
    </div>
  )
}

SourceCard.css = `
.protected-notice {
  margin: 1rem 0;
  padding: 0.75rem 1rem;
  border-radius: 10px;
  background: #fbeef3;
  color: var(--darkgray);
  font-size: 0.9rem;
}
.source-facts {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.75rem;
  margin: 1rem 0;
}
.source-facts dt {
  font-size: 0.72rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--gray);
  margin: 0;
}
.source-facts dd {
  margin: 0;
  color: var(--dark);
}
`

export default (() => SourceCard) satisfies QuartzComponentConstructor
