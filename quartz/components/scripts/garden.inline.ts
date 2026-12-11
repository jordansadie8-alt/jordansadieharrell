// 1. Upgrade Obsidian PDF embeds (![[file.pdf]]) into the reader with Open and Download buttons.
// 2. Discourage copying on pages marked `protected: true`.

function upgradePdfEmbeds() {
  const isProtected = !!document.querySelector(".protected-notice")
  document.querySelectorAll<HTMLIFrameElement>("article iframe.pdf").forEach((frame) => {
    if (frame.closest(".pdf-reader")) return
    const url = frame.getAttribute("src") ?? ""
    const name = decodeURIComponent(url.split("/").pop() ?? "Document").replace(/\.pdf.*$/i, "")
    const fig = document.createElement("figure")
    fig.className = "pdf-reader" + (isProtected ? " is-protected" : "")
    const bar = document.createElement("figcaption")
    bar.className = "pdf-bar"
    const title = document.createElement("span")
    title.className = "pdf-title"
    title.textContent = name
    const actions = document.createElement("span")
    actions.className = "pdf-actions"
    const open = document.createElement("a")
    open.href = url
    open.target = "_blank"
    open.className = "pdf-btn"
    open.textContent = "Open full screen"
    actions.append(open)
    if (!isProtected) {
      const dl = document.createElement("a")
      dl.href = url
      dl.download = name + ".pdf"
      dl.className = "pdf-btn pdf-download"
      dl.textContent = "Download PDF"
      actions.append(dl)
    } else {
      frame.src = url + "#toolbar=0&navpanes=0"
    }
    bar.append(title, actions)
    frame.replaceWith(fig)
    fig.append(bar, frame)
  })
}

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
  protect()
})
