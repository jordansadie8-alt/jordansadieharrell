import { PageLayout, SharedLayout } from "./quartz/cfg"
import * as Component from "./quartz/components"

// One clean column. No side columns: navigation lives in the top bar,
// and the graph and "what links here" sit at the foot of each page.
const notIndex = (page: any) => page.fileData.slug !== "index"

export const sharedPageComponents: SharedLayout = {
  head: Component.Head(),
  header: [Component.TopNav()],
  afterBody: [
    Component.ConditionalRender({ component: Component.Backlinks(), condition: notIndex }),
    Component.ConditionalRender({
      component: Component.Graph({
        localGraph: { depth: 2, showTags: false },
        globalGraph: { showTags: false },
      }),
      condition: (p) => notIndex(p) && p.fileData.slug !== "Map" && p.fileData.slug !== "Library",
    }),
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
    Component.ConditionalRender({
      component: Component.ContentMeta({ showReadingTime: true }),
      condition: notIndex,
    }),
    Component.TagList(),
    Component.SourceCard(),
    Component.ConditionalRender({
      component: Component.LibraryHub(),
      condition: (p) => p.fileData.slug === "Library",
    }),
    mapGraph,
  ],
  left: [],
  right: [],
}

export const defaultListPageLayout: PageLayout = {
  beforeBody: [Component.ArticleTitle(), Component.ContentMeta()],
  left: [],
  right: [],
}
