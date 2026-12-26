type Book = {
  title: string
  author: string
  year: string
  cover?: string
  pdf: string
  href: string
  mode: "single" | "spread"
  blurb: string
  scans: string[]
}

function libGo(href: string) {
  const url = new URL(href, window.location.toString())
  // @ts-ignore
  window.spaNavigate ? window.spaNavigate(url) : (window.location.href = url.toString())
}

function setupTabs(lib: HTMLElement) {
  const tabs = [...lib.querySelectorAll<HTMLAnchorElement>(".lib-tabs a")]
  const show = (name: string) => {
    tabs.forEach((t) => t.classList.toggle("active", t.dataset.tab === name))
    lib
      .querySelectorAll<HTMLElement>(".lib-panel")
      .forEach((p) => (p.hidden = p.dataset.panel !== name))
  }
  const fromHash = () => {
    const h = location.hash.replace("#", "")
    if (["books", "essays", "film", "music", "art"].includes(h)) show(h)
  }
  window.addEventListener("hashchange", fromHash)
  window.addCleanup(() => window.removeEventListener("hashchange", fromHash))
  // links elsewhere on the page (the left column) that point at a shelf
  const onShelfLink = (e: Event) => {
    const a = (e.target as HTMLElement).closest?.("a[href*='#']") as HTMLAnchorElement | null
    if (!a || a.closest(".lib-tabs")) return
    const url = new URL(a.href, location.href)
    if (url.pathname !== location.pathname) return
    const h = url.hash.replace("#", "")
    if (["books", "essays", "film", "music", "art"].includes(h)) window.setTimeout(() => show(h), 0)
  }
  document.addEventListener("click", onShelfLink)
  window.addCleanup(() => document.removeEventListener("click", onShelfLink))
  tabs.forEach((t) => {
    const onClick = (e: Event) => {
      e.preventDefault()
      history.replaceState(null, "", "#" + t.dataset.tab)
      show(t.dataset.tab!)
    }
    t.addEventListener("click", onClick)
    window.addCleanup(() => t.removeEventListener("click", onClick))
  })
  fromHash()
}

function setupBooks(lib: HTMLElement) {
  let lifted: { el: HTMLElement; layer: HTMLElement } | null = null
  const drop = () => {
    if (!lifted) return
    lifted.layer.remove()
    lifted.el.classList.remove("is-lifted")
    lib.classList.remove("has-lifted")
    lifted = null
  }
  const read = (b: Book) => {
    if (b.pdf) window.openReader({ src: b.pdf, title: b.title, mode: b.mode, download: true })
    else libGo(b.href)
  }
  const lift = (el: HTMLElement, b: Book, e: MouseEvent) => {
    drop()
    const layer = document.createElement("div")
    layer.className = "lift-layer"
    const card = document.createElement("div")
    card.className = "lift-card"
    const cover = el.firstElementChild!.cloneNode(true) as HTMLElement
    cover.classList.add("lift-cover")
    cover.setAttribute("data-hint", b.pdf ? "Click again to read" : "Click again for my notes")
    const info = document.createElement("div")
    info.className = "lift-info"
    info.innerHTML = `<h2></h2><p class="by"></p><p class="blurb"></p><div class="lift-actions"></div>`
    info.querySelector("h2")!.textContent = b.title
    info.querySelector(".by")!.textContent = [b.author, b.year].filter(Boolean).join(", ")
    info.querySelector(".blurb")!.textContent = b.blurb
    const actions = info.querySelector(".lift-actions")!
    const mk = (label: string, fn: () => void, primary = false) => {
      const a = document.createElement("button")
      a.textContent = label
      if (primary) a.className = "primary"
      a.addEventListener("click", (ev) => {
        ev.stopPropagation()
        fn()
      })
      actions.append(a)
    }
    if (b.pdf) mk("Read", () => read(b), true)
    mk("My notes", () => libGo(b.href), !b.pdf)
    if (b.scans.length)
      mk("Annotated pages", () =>
        window.openReader({ images: b.scans, title: b.title + ", annotated", mode: "spread" }),
      )
    cover.addEventListener("click", (ev) => {
      ev.stopPropagation()
      read(b)
    })
    card.append(cover, info)
    layer.append(card)
    layer.addEventListener("click", drop)
    card.addEventListener("click", (ev) => ev.stopPropagation())
    document.body.append(layer)
    el.classList.add("is-lifted")
    lib.classList.add("has-lifted")
    lifted = { el, layer }
    window.showHint(
      b.pdf ? "Click the cover again to read" : "Click the cover again for my notes",
      e.clientX,
      e.clientY,
    )
  }
  lib.querySelectorAll<HTMLElement>(".book").forEach((el) => {
    const b: Book = JSON.parse(el.dataset.book!)
    const onClick = (e: MouseEvent) => lift(el, b, e)
    el.addEventListener("click", onClick)
    window.addCleanup(() => el.removeEventListener("click", onClick))
  })
  const onKey = (e: KeyboardEvent) => e.key === "Escape" && drop()
  document.addEventListener("keydown", onKey)
  window.addCleanup(() => {
    document.removeEventListener("keydown", onKey)
    drop()
  })
}

function setupEssays(lib: HTMLElement) {
  lib.querySelectorAll<HTMLElement>(".essay").forEach((el) => {
    const e = JSON.parse(el.dataset.essay!)
    const open = () => {
      if (e.pdf)
        window.openReader({ src: e.pdf, title: e.title, mode: e.mode, download: !e.protected })
      else libGo(e.href)
    }
    const once = (ev: MouseEvent) => {
      lib.querySelectorAll(".essay.sel").forEach((x) => x.classList.remove("sel"))
      el.classList.add("sel")
      window.showHint("Double-click to read", ev.clientX, ev.clientY)
    }
    el.addEventListener("click", once)
    el.addEventListener("dblclick", open)
    window.addCleanup(() => {
      el.removeEventListener("click", once)
      el.removeEventListener("dblclick", open)
    })
  })
}

function setupArt(lib: HTMLElement) {
  const wall = lib.querySelector<HTMLElement>(".art-wall")
  if (!wall) return
  const images: string[] = JSON.parse(wall.dataset.images!)
  const onClick = (e: Event) => {
    const t = e.target as HTMLElement
    if (t.tagName !== "IMG") return
    window.openReader({
      images,
      start: Number(t.dataset.i),
      title: "Visual references",
      mode: "spread",
    })
  }
  wall.addEventListener("click", onClick)
  window.addCleanup(() => wall.removeEventListener("click", onClick))
}

document.addEventListener("nav", () => {
  const lib = document.querySelector<HTMLElement>(".library")
  if (!lib) return
  setupTabs(lib)
  setupBooks(lib)
  setupEssays(lib)
  setupArt(lib)
})
