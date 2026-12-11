import { PageLayout, SharedLayout } from "./quartz/cfg"
import * as Component from "./quartz/components"

// components shared across all pages
export const sharedPageComponents: SharedLayout = {
  head: Component.Head(),
  header: [],
  afterBody: [Component.GardenScripts()],
  footer: Component.Footer({
    links: {
      Substack: "https://jordansadie.substack.com",
      TikTok: "https://www.tiktok.com/@jordansadieee",
      LinkedIn: "https://www.linkedin.com/in/jordan-sadie-harrell/",
    },
  }),
}

const explorer = Component.Explorer({
  title: "Wander",
  folderDefaultState: "collapsed",
  filterFn: (node) =>
    !["tags", "seeds", "98_public_assets", "98-public-assets"].includes(
      node.slugSegment.toLowerCase(),
    ),
})

const mapGraph = Component.ConditionalRender({
  component: Component.Graph({
    localGraph: {
      depth: -1,
      scale: 0.9,
      repelForce: 0.6,
      centerForce: 0.25,
      linkDistance: 40,
      fontSize: 0.5,
      opacityScale: 2,
      showTags: false,
      enableRadial: false,
    },
  }),
  condition: (page) => page.fileData.slug?.toLowerCase() === "map",
})

const graph = Component.Graph({
  localGraph: { depth: 2, showTags: false, scale: 1.05 },
  globalGraph: { showTags: false, enableRadial: true },
})

// components for pages that display a single page (e.g. a single note)
export const defaultContentPageLayout: PageLayout = {
  beforeBody: [
    Component.ConditionalRender({
      component: Component.Breadcrumbs({ rootName: "Home" }),
      condition: (page) => page.fileData.slug !== "index",
    }),
    Component.ConditionalRender({
      component: Component.ArticleTitle(),
      condition: (page) => page.fileData.slug !== "index",
    }),
    Component.ConditionalRender({
      component: Component.ContentMeta({ showReadingTime: true }),
      condition: (page) => page.fileData.slug !== "index",
    }),
    Component.TagList(),
    Component.SourceCard(),
    mapGraph,
  ],
  left: [
    Component.PageTitle(),
    Component.MobileOnly(Component.Spacer()),
    Component.Search(),
    explorer,
  ],
  right: [graph, Component.DesktopOnly(Component.TableOfContents()), Component.Backlinks()],
}

// components for pages that display lists of pages  (e.g. tags or folders)
export const defaultListPageLayout: PageLayout = {
  beforeBody: [
    Component.Breadcrumbs({ rootName: "Home" }),
    Component.ArticleTitle(),
    Component.ContentMeta(),
  ],
  left: [
    Component.PageTitle(),
    Component.MobileOnly(Component.Spacer()),
    Component.Search(),
    explorer,
  ],
  right: [graph],
}
