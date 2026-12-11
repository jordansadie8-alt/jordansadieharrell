import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { pathToRoot } from "../util/path"

const links: [string, string][] = [
  ["Library", "Library"],
  ["Dictionary", "Dictionary/"],
  ["Writing", "Writing/"],
  ["Theories", "Theories"],
  ["Map", "Map"],
  ["Contact", "Contact"],
]

const TopNav: QuartzComponent = ({ fileData, cfg }: QuartzComponentProps) => {
  const root = pathToRoot(fileData.slug!)
  return (
    <nav class="top-nav">
      <a class="brand" href={root}>
        {cfg.pageTitle}
      </a>
      <div class="top-links">
        {links.map(([label, href]) => (
          <a href={`${root}/${href}`}>{label}</a>
        ))}
        <a class="surprise-me" href="#" data-hint="Takes you to a random page">
          Surprise me
        </a>
      </div>
    </nav>
  )
}

TopNav.css = `
.top-nav {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 1rem;
  flex-wrap: wrap;
  padding: 1.4rem 0 1rem;
  border-bottom: 1px solid #111;
  margin-bottom: 1.5rem;
}
.top-nav a {
  color: #111;
  background: none !important;
  text-decoration: none;
  font-size: 0.78rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.top-nav .brand {
  font-weight: 700;
  letter-spacing: 0.04em;
}
.top-nav .top-links {
  display: flex;
  gap: 1.1rem;
  flex-wrap: wrap;
}
.top-nav .top-links a:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}
`

export default (() => TopNav) satisfies QuartzComponentConstructor
