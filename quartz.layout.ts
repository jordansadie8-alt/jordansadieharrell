import { PageLayout, SharedLayout } from "./quartz/cfg"
import * as Component from "./quartz/components"

// Wikipedia-like: a fixed left column for navigation, one scrolling middle.
// No right column and no per-page graph: the mind map is the home page.
const notIndex = (page: any) => page.fileData.slug !== "index"

export const sharedPageComponents: SharedLayout = {
  head: Component.Head(),
  header: [],
  afterBody: [
    Component.ConditionalRender({ component: Component.WikiFoot(), condition: notIndex }),
    Component.ConditionalRender({ component: Component.Backlinks(), condition: notIndex }),
    Component.GardenScripts(),
  ],
  footer: Component.Footer({
    links: {
      Substack: "https://jordansadie.substack.com",
      TikTok: "https://www.tiktok.com/@jordansadieee",
      Instagram: "https://instagram.com/jordansadiee",
      LinkedIn: "https://www.linkedin.com/in/jordan-sadie-harrell/",
    },
  }),
}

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

export const defaultContentPageLayout: PageLayout = {
  beforeBody: [
    Component.ConditionalRender({ component: Component.Landing(), condition: (p) => !notIndex(p) }),
    Component.ConditionalRender({ component: Component.ArticleTitle(), condition: notIndex }),
    Component.ConditionalRender({ component: Component.WikiTagline(), condition: notIndex }),
    Component.SourceCard(),
    Component.ConditionalRender({
      component: Component.LibraryHub(),
      condition: (p) => p.fileData.slug === "Library",
    }),
    mapGraph,
  ],
  left: [
    Component.SideNav(),
    Component.Search(),
    Component.Explorer({
      title: "Everything",
      folderDefaultState: "collapsed",
      filterFn: (node) =>
        !["tags", "Seeds", "98_Public_Assets", "templates", "Map", "index"].includes(node.slugSegment),
    }),
  ],
  right: [],
}

export const defaultListPageLayout: PageLayout = {
  beforeBody: [Component.ArticleTitle(), Component.WikiTagline()],
  left: [
    Component.SideNav(),
    Component.Search(),
    Component.Explorer({
      title: "Everything",
      folderDefaultState: "collapsed",
      filterFn: (node) =>
        !["tags", "Seeds", "98_Public_Assets", "templates", "Map", "index"].includes(node.slugSegment),
    }),
  ],
  right: [],
}
