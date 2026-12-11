import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { pathToRoot } from "../util/path"

// The fixed left column: name (back to the mind map), then the main sections.
const links: [string, string][] = [
  ["Library", "Library"],
  ["Dictionary", "Dictionary/"],
  ["Writing", "Writing/"],
  ["Theories", "Theories"],
  ["Artifacts", "Artifacts"],
  ["Contact", "Contact"],
]

const SideNav: QuartzComponent = ({ fileData, cfg }: QuartzComponentProps) => {
  const root = pathToRoot(fileData.slug!)
  return (
    <nav class="side-nav">
      <a class="brand" href={root} data-hint="Click for mind map" data-hint-delay="250">
        {cfg.pageTitle}
      </a>
      <ul class="side-links">
        {links.map(([label, href]) => (
          <li>
            <a href={`${root}/${href}`}>{label}</a>
          </li>
        ))}
        <li>
          <a class="surprise-me" href="#" data-hint="Takes you to a random page">
            Surprise me
          </a>
        </li>
      </ul>
    </nav>
  )
}

export default (() => SideNav) satisfies QuartzComponentConstructor
