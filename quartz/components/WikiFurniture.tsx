import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { FullSlug, resolveRelative } from "../util/path"
import { classNames } from "../util/lang"
import { getDate } from "./Date"

// Small pieces of classic encyclopedia furniture around each article.

/** The line under the title, like "From Wikipedia, the free encyclopedia". */
const Tagline: QuartzComponent = ({ fileData, cfg, displayClass }: QuartzComponentProps) => {
  const type = String(fileData.frontmatter?.type ?? "")
  const seed = type === "seed"
  return (
    <p class={classNames(displayClass, "wiki-tagline")}>
      {seed
        ? "A page that has been named but not written yet"
        : `From ${cfg.pageTitle}, a living wiki`}
    </p>
  )
}
export const WikiTagline = (() => Tagline) satisfies QuartzComponentConstructor

/** Tags as a Categories box, then the last edited line, at the foot of the article. */
const Foot: QuartzComponent = ({ fileData, cfg, displayClass }: QuartzComponentProps) => {
  const tags = (fileData.frontmatter?.tags ?? []) as string[]
  const date = fileData.dates ? getDate(cfg, fileData) : undefined
  const when = date
    ? date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
    : ""
  if (tags.length === 0 && !when) return null
  return (
    <div class={classNames(displayClass, "wiki-foot")}>
      {tags.length > 0 && (
        <div class="catlinks">
          <b>Categories:</b>{" "}
          <ul>
            {tags.map((tag) => (
              <li>
                <a
                  href={resolveRelative(fileData.slug!, `tags/${tag}` as FullSlug)}
                  class="internal tag-link"
                >
                  {tag}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
      {when && <p class="lastmod">This page was last edited on {when}.</p>}
    </div>
  )
}
export const WikiFoot = (() => Foot) satisfies QuartzComponentConstructor
