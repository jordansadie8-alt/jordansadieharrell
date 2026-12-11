// Site-wide behaviour: the reader (PDFs and image spreads), soft cursor hints,
// "surprise me", PDF embed upgrades, and protection for Jordan's own work.

const PDFJS = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.min.mjs"
const PDFJS_WORKER = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs"
let pdfjsLib: any = null
async function loadPdfJs() {
  if (pdfjsLib) return pdfjsLib
  pdfjsLib = await import(/* @vite-ignore */ PDFJS)
  pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER
  return pdfjsLib
}

function gardenGo(href: string) {
  const url = new URL(href, window.location.toString())
  window.spaNavigate ? window.spaNavigate(url) : (window.location.href = url.toString())
}

// ---------- soft hints that follow the cursor ----------
let hintEl: HTMLDivElement | null = null
let hintTimer: number | undefined
function hint() {
  if (!hintEl) {
    hintEl = document.createElement("div")
    hintEl.className = "soft-hint"
    document.body.append(hintEl)
  }
  return hintEl
}
function placeHint(x: number, y: number) {
  const h = hint()
  h.style.left = Math.min(x + 16, window.innerWidth - h.offsetWidth - 12) + "px"
  h.style.top = y + 18 + "px"
}
window.showHint = (text: string, x: number, y: number) => {
  const h = hint()
  h.textContent = text
  placeHint(x, y)
  h.classList.add("on")
  clearTimeout(hintTimer)
  hintTimer = window.setTimeout(() => h.classList.remove("on"), 1800)
}
const finePointer = window.matchMedia("(pointer: fine)").matches
let hovered: HTMLElement | null = null
document.addEventListener("mouseover", (e) => {
  if (!finePointer) return
  const t = (e.target as HTMLElement).closest?.("[data-hint]") as HTMLElement | null
  if (t === hovered) return
  hovered = t
  clearTimeout(hintTimer)
  hint().classList.remove("on")
  if (!t) return
  const { clientX, clientY } = e
  hintTimer = window.setTimeout(
    () => window.showHint(t.dataset.hint!, clientX, clientY),
    Number(t.dataset.hintDelay ?? 900),
  )
})
document.addEventListener("mousemove", (e) => {
  if (hintEl?.classList.contains("on")) placeHint(e.clientX, e.clientY)
})
document.addEventListener("mousedown", () => {
  clearTimeout(hintTimer)
  hintEl?.classList.remove("on")
})

// ---------- reader ----------
window.openReader = async (opts: ReaderOptions) => {
  document.querySelector(".reader")?.remove()
  let mode = opts.mode ?? "single"
  const r = document.createElement("div")
  r.className = "reader"
  r.innerHTML = `
    <div class="r-bar">
      <span class="r-title"></span>
      <span class="r-count"></span>
      <span class="r-tools">
        <button class="r-mode" data-hint="Switch between one page and two-page spreads"></button>
        <a class="r-dl" target="_blank" rel="noopener">Download</a>
        <button class="r-close" aria-label="Close">Close</button>
      </span>
    </div>
    <div class="r-stage"><div class="r-pages"></div></div>
    <button class="r-prev" aria-label="Previous">‹</button>
    <button class="r-next" aria-label="Next">›</button>`
  document.body.append(r)
  document.documentElement.classList.add("reader-open")
  const $ = <T extends HTMLElement>(s: string) => r.querySelector(s) as T
  $(".r-title").textContent = opts.title ?? ""
  const dl = $<HTMLAnchorElement>(".r-dl")
  if (opts.src && opts.download !== false) {
    dl.href = opts.src
    dl.setAttribute("download", "")
  } else dl.remove()
  const pagesEl = $(".r-pages")
  const stage = $(".r-stage")

  const close = () => {
    r.remove()
    document.documentElement.classList.remove("reader-open")
    document.removeEventListener("keydown", onKey)
  }
  $(".r-close").addEventListener("click", close)

  // a source is a list of "pages": images, or PDF pages rendered on demand
  let count = 0
  let renderPage: (i: number) => Promise<HTMLElement>
  if (opts.images) {
    count = opts.images.length
    renderPage = async (i) => {
      const img = document.createElement("img")
      img.src = opts.images![i]
      img.className = "r-page"
      return img
    }
  } else {
    try {
      const lib = await loadPdfJs()
      const doc = await lib.getDocument({ url: opts.src }).promise
      count = doc.numPages
      renderPage = async (i) => {
        const page = await doc.getPage(i + 1)
        const base = page.getViewport({ scale: 1 })
        const h = stage.clientHeight - 24
        const scale = (h / base.height) * (window.devicePixelRatio || 1)
        const vp = page.getViewport({ scale })
        const c = document.createElement("canvas")
        c.width = vp.width
        c.height = vp.height
        c.style.height = h + "px"
        c.className = "r-page"
        await page.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise
        return c
      }
    } catch {
      // the host does not allow reading the file directly; fall back to an embedded viewer
      const same = new URL(opts.src!, location.href).origin === location.origin
      const frame = document.createElement("iframe")
      frame.className = "r-frame"
      frame.src = same
        ? opts.src!
        : `https://docs.google.com/viewer?embedded=true&url=${encodeURIComponent(opts.src!)}`
      pagesEl.replaceWith(frame)
      ;[".r-prev", ".r-next", ".r-mode", ".r-count"].forEach((s) => $(s)?.remove())
      return
    }
  }

  // spreads: in PDFs the first page (the cover) stands alone, like a real book
  const spreads = () => {
    const out: number[][] = []
    if (mode === "single") for (let i = 0; i < count; i++) out.push([i])
    else {
      let i = 0
      if (!opts.images) out.push([i++])
      for (; i < count; i += 2) out.push(i + 1 < count ? [i, i + 1] : [i])
    }
    return out
  }
  let list = spreads()
  let at = Math.max(
    0,
    list.findIndex((s) => s.includes(opts.start ?? 0)),
  )
  const show = async () => {
    const want = list[at]
    $(".r-count").textContent = `${want.map((p) => p + 1).join(" and ")} of ${count}`
    const els = await Promise.all(want.map(renderPage))
    pagesEl.replaceChildren(...els)
    pagesEl.classList.toggle("is-spread", want.length === 2)
  }
  const modeBtn = $(".r-mode")
  const label = () => (modeBtn.textContent = mode === "spread" ? "One page" : "Two pages")
  label()
  modeBtn.addEventListener("click", () => {
    const page = list[at][0]
    mode = mode === "spread" ? "single" : "spread"
    list = spreads()
    at = Math.max(
      0,
      list.findIndex((s) => s.includes(page)),
    )
    label()
    show()
  })
  const step = (d: number) => {
    at = Math.min(list.length - 1, Math.max(0, at + d))
    show()
  }
  $(".r-prev").addEventListener("click", () => step(-1))
  $(".r-next").addEventListener("click", () => step(1))
  function onKey(e: KeyboardEvent) {
    if (e.key === "Escape") close()
    if (e.key === "ArrowRight") step(1)
    if (e.key === "ArrowLeft") step(-1)
  }
  document.addEventListener("keydown", onKey)
  await show()
}

// ---------- surprise me ----------
async function surprise(e: Event) {
  e.preventDefault()
  const data = await fetchData
  const slugs = Object.keys(data).filter(
    (s) =>
      !s.startsWith("Seeds/") && !s.startsWith("tags/") && s !== "index" && !s.endsWith("/index"),
  )
  const pick = slugs[Math.floor(Math.random() * slugs.length)]
  const base = document.body.dataset.slug ?? ""
  const up = "../".repeat(base.split("/").length - 1) || "./"
  gardenGo(up + pick)
}

// ---------- PDF embeds inside notes ----------
function upgradePdfEmbeds() {
  const isProtected = !!document.querySelector(".protected-notice")
  document.querySelectorAll<HTMLIFrameElement>("article iframe.pdf").forEach((frame) => {
    if (frame.closest(".pdf-reader")) return
    const url = frame.getAttribute("src") ?? ""
    const name = decodeURIComponent(url.split("/").pop() ?? "Document")
      .replace(/\.pdf.*$/i, "")
      .replace(/-/g, " ")
    const fig = document.createElement("figure")
    fig.className = "pdf-reader" + (isProtected ? " is-protected" : "")
    fig.innerHTML = `<figcaption class="pdf-bar"><span class="pdf-title"></span><span class="pdf-actions"></span></figcaption>`
    fig.querySelector(".pdf-title")!.textContent = name
    const actions = fig.querySelector(".pdf-actions")!
    const read = document.createElement("button")
    read.className = "pdf-btn"
    read.textContent = "Open reader"
    read.dataset.openReader = JSON.stringify({ src: url, title: name, download: !isProtected })
    actions.append(read)
    if (!isProtected) {
      const dl = document.createElement("a")
      dl.href = url
      dl.download = name + ".pdf"
      dl.className = "pdf-btn pdf-download"
      dl.textContent = "Download PDF"
      actions.append(dl)
    } else frame.src = url + "#toolbar=0&navpanes=0"
    frame.replaceWith(fig)
    fig.append(frame)
  })
}

function bindReaders() {
  document.querySelectorAll<HTMLElement>("[data-open-reader]").forEach((el) => {
    const fn = (e: Event) => {
      e.preventDefault()
      window.openReader(JSON.parse(el.dataset.openReader!))
    }
    el.addEventListener("click", fn)
    window.addCleanup(() => el.removeEventListener("click", fn))
  })
  document.querySelectorAll<HTMLElement>(".surprise-me").forEach((el) => {
    el.addEventListener("click", surprise)
    window.addCleanup(() => el.removeEventListener("click", surprise))
  })
}

// ---------- protection for Jordan's own work ----------
const block = (e: Event) => e.preventDefault()
const blockKeys = (e: KeyboardEvent) => {
  const k = e.key.toLowerCase()
  if ((e.metaKey || e.ctrlKey) && ["c", "x", "s", "p", "a"].includes(k)) e.preventDefault()
}
function protect() {
  const on = !!document.querySelector(".protected-notice")
  document.documentElement.classList.toggle("protected-page", on)
  const article = document.querySelector("article")
  if (!on || !article) return
  for (const ev of ["copy", "cut", "contextmenu", "dragstart"]) {
    article.addEventListener(ev, block)
    window.addCleanup(() => article.removeEventListener(ev, block))
  }
  document.addEventListener("keydown", blockKeys)
  window.addCleanup(() => document.removeEventListener("keydown", blockKeys))
}

document.addEventListener("nav", () => {
  upgradePdfEmbeds()
  bindReaders()
  protect()
  document.querySelector(".reader")?.remove()
  document.documentElement.classList.remove("reader-open")
})
