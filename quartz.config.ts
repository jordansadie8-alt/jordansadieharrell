import { QuartzConfig } from "./quartz/cfg"
import * as Plugin from "./quartz/plugins"

/**
 * Quartz 4 Configuration
 *
 * See https://quartz.jzhao.xyz/configuration for more information.
 */
const config: QuartzConfig = {
  configuration: {
    pageTitle: "Jordan Sadie Harrell",
    pageTitleSuffix: "",
    enableSPA: true,
    enablePopovers: true,
    analytics: null,
    locale: "en-US",
    baseUrl: "jordansadieharrell.vercel.app",
    ignorePatterns: ["private", "templates", ".obsidian", "**/*.base"],
    defaultDateType: "modified",
    theme: {
      fontOrigin: "googleFonts",
      cdnCaching: true,
      typography: {
        header: { name: "TikTok Sans", weights: [400, 500, 600, 700] },
        body: { name: "TikTok Sans", weights: [400, 500, 600] },
        code: "IBM Plex Mono",
      },
      colors: {
        lightMode: {
          light: "#ffffff",
          lightgray: "#e9e9e9",
          gray: "#8a8a8a",
          darkgray: "#2a2a2a",
          dark: "#111111",
          secondary: "#111111",
          tertiary: "#6f6f6f",
          highlight: "rgba(0, 0, 0, 0.04)",
          textHighlight: "#f8d9e4",
        },
        darkMode: {
          light: "#ffffff",
          lightgray: "#e9e9e9",
          gray: "#8a8a8a",
          darkgray: "#2a2a2a",
          dark: "#111111",
          secondary: "#111111",
          tertiary: "#6f6f6f",
          highlight: "rgba(0, 0, 0, 0.04)",
          textHighlight: "#f8d9e4",
        },
      },
    },
  },
  plugins: {
    transformers: [
      Plugin.NoDashes(),
      Plugin.FrontMatter(),
      Plugin.CreatedModifiedDate({
        priority: ["frontmatter", "git", "filesystem"],
      }),
      Plugin.SyntaxHighlighting({
        theme: {
          light: "github-light",
          dark: "github-dark",
        },
        keepBackground: false,
      }),
      Plugin.ObsidianFlavoredMarkdown({ enableInHtmlEmbed: false }),
      Plugin.GitHubFlavoredMarkdown(),
      Plugin.TableOfContents(),
      Plugin.CrawlLinks({ markdownLinkResolution: "shortest" }),
      Plugin.Wiki(),
      Plugin.Description(),
      Plugin.Latex({ renderEngine: "katex" }),
    ],
    filters: [Plugin.RemoveDrafts()],
    emitters: [
      Plugin.AliasRedirects(),
      Plugin.ComponentResources(),
      Plugin.ContentPage(),
      Plugin.FolderPage(),
      Plugin.TagPage(),
      Plugin.ContentIndex({
        enableSiteMap: true,
        enableRSS: true,
      }),
      Plugin.Assets(),
      Plugin.Static(),
      Plugin.Favicon(),
      Plugin.NotFoundPage(),
      // Social preview images are slow to build; re-enable later if wanted
      // Plugin.CustomOgImages(),
    ],
  },
}

export default config
