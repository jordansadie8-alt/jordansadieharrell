import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { pathToRoot } from "../util/path"

// The fixed left column, in the manner of classic Wikipedia:
// the wordmark (back to the mind map), then small groups of links.
type Group = { title: string; links: [string, string][] }

const groups: Group[] = [
  {
    title: "Library",
    links: [
      ["Books", "Library#books"],
      ["Essays", "Library#essays"],
      ["Film", "Library#film"],
      ["Music", "Library#music"],
      ["Art", "Library#art"],
    ],
  },
  {
    title: "My work",
    links: [
      ["Theories", "Theories"],
      ["Writing", "Writing/"],
      ["Visual Art", "Visual-Art"],
    ],
  },
  {
    title: "Reference",
    links: [
      ["Dictionary", "Dictionary/"],
      ["Artifacts", "Artifacts"],
    ],
  },
  {
    title: "About",
    links: [["Contact", "Contact"]],
  },
]

const SideNav: QuartzComponent = ({ fileData, cfg }: QuartzComponentProps) => {
  const root = pathToRoot(fileData.slug!)
  return (
    <nav class="side-nav" aria-label="Site">
      <a class="brand" href={root} data-hint="Click for mind map" data-hint-delay="250">
        <span class="brand-name">{cfg.pageTitle}</span>
        <span class="brand-sub">A living wiki</span>
      </a>
      <div class="side-group">
        <h3>Navigation</h3>
        <ul>
          <li>
            <a href={root}>Main page</a>
          </li>
          <li>
            <a href={`${root}/Map`}>Contents</a>
          </li>
          <li>
            <a href={`${root}/Library`}>Library</a>
          </li>
          <li>
            <a class="surprise-me" href="#" data-hint="Takes you to a random page">
              Learn something new
            </a>
          </li>
        </ul>
      </div>
      {groups.map((g) => (
        <div class="side-group">
          <h3>{g.title}</h3>
          <ul>
            {g.links.map(([label, href]) => (
              <li>
                <a href={`${root}/${href}`}>{label}</a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}

export default (() => SideNav) satisfies QuartzComponentConstructor
