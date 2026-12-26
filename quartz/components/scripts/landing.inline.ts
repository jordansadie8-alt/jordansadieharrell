import * as d3 from "d3"

type N = d3.SimulationNodeDatum & {
  id: string
  label: string
  href: string
  kind: "hub" | "img" | "dot" | "seed"
  sub?: boolean
  img?: string
  hub?: string
  loose?: boolean
  r: number
  pad: number
}

function go(href: string) {
  const url = new URL(href, window.location.toString())
  // @ts-ignore
  window.spaNavigate ? window.spaNavigate(url) : (window.location.href = url.toString())
}

function render(section: HTMLElement) {
  const stage = section.querySelector(".landing-stage") as HTMLElement
  stage.innerHTML = ""
  const data = JSON.parse(section.dataset.graph!)
  // the map is drawn with small dots only, as in Obsidian: no pictures, no loose images
  data.nodes = data.nodes
    .filter((n: any) => !n.loose)
    .map((n: any) => (n.kind === "img" ? { ...n, kind: "dot" } : n))
  const W = stage.clientWidth
  const H = stage.clientHeight
  const small = W < 700
  const ids = new Set(data.nodes.map((n: any) => n.id))
  const links = data.links.filter((l: any) => ids.has(l.source) && ids.has(l.target))
  // a dot grows with the number of pages it touches, as in Obsidian
  const degree = new Map<string, number>()
  for (const l of links) {
    if (l.hub) continue
    degree.set(l.source, (degree.get(l.source) ?? 0) + 1)
    degree.set(l.target, (degree.get(l.target) ?? 0) + 1)
  }
  const nodes: N[] = data.nodes.map((n: any) => {
    const deg = degree.get(n.id) ?? 0
    const r =
      n.kind === "hub"
        ? n.sub
          ? 4.5
          : 6
        : n.kind === "seed"
          ? 1.5 + Math.min(1.5, Math.sqrt(deg) * 0.5)
          : 2.3 + Math.min(2.7, Math.sqrt(deg) * 0.55)
    // sections keep a little clear space around them for their names
    const pad = n.kind === "hub" ? (n.sub ? 20 : 26) : 2
    return { ...n, r, pad }
  })
  const byId = new Map(nodes.map((n) => [n.id, n]))

  // hubs start on a ring so the map opens out like a flower
  const hubs = nodes.filter((n) => n.kind === "hub")
  hubs.forEach((h, i) => {
    const a = (i / hubs.length) * Math.PI * 2 - Math.PI / 2
    h.x = W / 2 + Math.cos(a) * W * 0.3
    h.y = H / 2 + Math.sin(a) * H * 0.3
  })
  // seeds start beside the first page that names them
  const seedHome = new Map<string, N>()
  for (const l of links) {
    if (!l.seed) continue
    const s = byId.get(l.source)!
    const t = byId.get(l.target)!
    const [seed, home] = t.kind === "seed" ? [t, s] : [s, t]
    if (!seedHome.has(seed.id)) seedHome.set(seed.id, home)
  }
  nodes.forEach((n) => {
    if (n.kind === "hub" || n.kind === "seed") return
    const h = byId.get(n.hub!)
    n.x = (h?.x ?? W / 2) + (Math.random() - 0.5) * 80
    n.y = (h?.y ?? H / 2) + (Math.random() - 0.5) * 80
  })
  nodes.forEach((n) => {
    if (n.kind !== "seed") return
    const h = seedHome.get(n.id)
    n.x = (h?.x ?? W / 2) + (Math.random() - 0.5) * 120
    n.y = (h?.y ?? H / 2) + (Math.random() - 0.5) * 120
  })

  const svg = d3
    .select(stage)
    .append("svg")
    .attr("viewBox", `0 0 ${W} ${H}`)
    .attr("width", W)
    .attr("height", H)
  const defs = svg.append("defs")
  const world = svg.append("g")

  const link = world
    .append("g")
    .attr("class", "lm-links")
    .selectAll("line")
    .data(links)
    .join("line")
    .attr("class", (l: any) => (l.trunk ? "trunk-link" : l.hub ? "hub-link" : "note-link"))

  const node = world
    .append("g")
    .selectAll<SVGGElement, N>("g")
    .data(nodes)
    .join("g")
    .attr("class", (d) => `lm-node ${d.kind}`)
    .style("cursor", "pointer")
  // an invisible target, so little dots are still easy to click and tap
  node
    .append("circle")
    .attr("class", "hit")
    .attr("r", (d) => Math.max(d.r + 3, 7))

  node
    .filter((d) => d.kind === "img")
    .each(function (d, i) {
      const cid = `lmclip${i}`
      defs.append("clipPath").attr("id", cid).append("circle").attr("r", d.r)
      d3.select(this)
        .append("image")
        .attr("href", "./" + d.img)
        .attr("x", -d.r)
        .attr("y", -d.r)
        .attr("width", d.r * 2)
        .attr("height", d.r * 2)
        .attr("preserveAspectRatio", "xMidYMid slice")
        .attr("clip-path", `url(#${cid})`)
      d3.select(this).append("circle").attr("class", "ring").attr("r", d.r)
    })
  node
    .filter((d) => d.kind === "dot" || d.kind === "seed")
    .append("circle")
    .attr("r", (d) => d.r)
  node
    .filter((d) => d.kind === "hub")
    .append("circle")
    .attr("r", (d) => d.r)
  const hubLabel = node
    .filter((d) => d.kind === "hub")
    .append("text")
    .attr("class", "lm-hub-label")
    .attr("text-anchor", "middle")
    .style("font-size", "13px")
    .attr("dy", (d) => d.r + 15)
    .text((d) => d.label)
  // names appear under the dots once you zoom in, as in Obsidian
  const label = node
    .filter((d) => d.kind !== "hub" && !d.loose)
    .append("text")
    .attr("class", "lm-label")
    .attr("text-anchor", "middle")
    .text((d) => (d.label.length > 34 ? d.label.slice(0, 32) + "…" : d.label))

  const dots = node.selectAll<SVGCircleElement, N>("circle:not(.hit)")
  const tip = d3.select(stage).append("div").attr("class", "lm-tip")

  const sim = d3
    .forceSimulation(nodes)
    .force(
      "link",
      d3
        .forceLink(links)
        .id((d: any) => d.id)
        .distance((l: any) =>
          l.trunk ? (small ? 140 : 150) : l.hub ? (small ? 60 : 80) : l.seed ? 30 : 55,
        )
        .strength((l: any) => (l.trunk ? 0.6 : l.hub ? 0.5 : l.seed ? 0.12 : 0.04)),
    )
    .force(
      "charge",
      d3
        .forceManyBody()
        .strength((d: any) =>
          d.kind === "hub" ? (small ? -1100 : -900) : d.kind === "seed" ? -9 : -22,
        ),
    )
    .force(
      "collide",
      d3.forceCollide().radius((d: any) => d.r + d.pad),
    )
    .force("x", d3.forceX(W / 2).strength(small ? 0.075 : 0.03))
    .force("y", d3.forceY(H / 2).strength(small ? 0.02 : 0.04))
    .alphaDecay(0.02)

  // the cursor gently pushes dots away, so the map feels alive
  let mouse: [number, number] | null = null
  sim.force("cursor", () => {
    if (!mouse) return
    for (const n of nodes) {
      if (n.kind === "hub") continue
      const dx = n.x! - mouse[0]
      const dy = n.y! - mouse[1]
      const d2 = dx * dx + dy * dy
      if (d2 < 6400 && d2 > 1) {
        const k = (1 - Math.sqrt(d2) / 80) * 0.9
        n.vx! += (dx / Math.sqrt(d2)) * k
        n.vy! += (dy / Math.sqrt(d2)) * k
      }
    }
  })

  sim.on("tick", () => {
    link
      .attr("x1", (d: any) => d.source.x)
      .attr("y1", (d: any) => d.source.y)
      .attr("x2", (d: any) => d.target.x)
      .attr("y2", (d: any) => d.target.y)
    node.attr("transform", (d) => `translate(${d.x},${d.y})`)
  })

  const zoom = d3
    .zoom<SVGSVGElement, unknown>()
    .scaleExtent([0.2, 7])
    .on("zoom", (e) => {
      world.attr("transform", e.transform)
      const k = e.transform.k
      // section names keep one size on screen at every zoom
      // dots stay little on screen however far in you go
      const shrink = k > 1 ? Math.pow(k, 0.75) : 1
      dots.attr("r", (d) => d.r / shrink)
      hubLabel.style("font-size", 13 / k + "px").attr("dy", (d) => d.r / shrink + 15 / k)
      // labels keep one size on screen and only show once there is room for them
      world.classed("show-labels", k >= 1.7)
      world.classed("show-all-labels", k >= 3)
      if (k >= 1.7) label.attr("font-size", 10 / k).attr("dy", (d) => d.r / shrink + 11 / k)
    })
  svg.call(zoom as any)
  svg.on("mousemove", (e) => {
    const t = d3.zoomTransform(svg.node()!)
    mouse = t.invert(d3.pointer(e)) as [number, number]
    if (sim.alpha() < 0.08) sim.alpha(0.08).restart()
  })
  svg.on("mouseleave", () => (mouse = null))

  const neighbours = new Map<string, Set<string>>()
  links.forEach((l: any) => {
    const a = typeof l.source === "object" ? l.source.id : l.source
    const b = typeof l.target === "object" ? l.target.id : l.target
    if (!neighbours.has(a)) neighbours.set(a, new Set())
    if (!neighbours.has(b)) neighbours.set(b, new Set())
    neighbours.get(a)!.add(b)
    neighbours.get(b)!.add(a)
  })

  node
    .on("mouseenter", function (e, d) {
      const near = neighbours.get(d.id) ?? new Set()
      node.classed("dim", (n) => n.id !== d.id && !near.has(n.id))
      link.classed("lit", (l: any) => l.source.id === d.id || l.target.id === d.id)
      d3.select(this).raise().classed("hover", true)
      if (d.kind !== "hub") {
        const [x, y] = d3.pointer(e, stage)
        tip
          .text(d.label)
          .style("left", x + 14 + "px")
          .style("top", y + 10 + "px")
          .classed("on", true)
      }
    })
    .on("mousemove", (e) => {
      const [x, y] = d3.pointer(e, stage)
      tip.style("left", x + 14 + "px").style("top", y + 10 + "px")
    })
    .on("mouseleave", function () {
      node.classed("dim", false)
      link.classed("lit", false)
      d3.select(this).classed("hover", false)
      tip.classed("on", false)
    })
    .on("click", (_e, d) => go("./" + d.href))
    .call(
      d3
        .drag<SVGGElement, N>()
        .on("start", (e, d) => {
          if (!e.active) sim.alphaTarget(0.25).restart()
          d.fx = d.x
          d.fy = d.y
        })
        .on("drag", (e, d) => {
          d.fx = e.x
          d.fy = e.y
        })
        .on("end", (e, d) => {
          if (!e.active) sim.alphaTarget(0)
          d.fx = null
          d.fy = null
        }) as any,
    )

  // once the map has opened out, frame all of it on screen
  const fit = () => {
    const xs = nodes.map((n) => n.x!),
      ys = nodes.map((n) => n.y!)
    const pad = 95
    const x0 = Math.min(...xs) - pad,
      x1 = Math.max(...xs) + pad
    const y0 = Math.min(...ys) - pad,
      y1 = Math.max(...ys) + pad
    // keep clear of the title at the top and the link at the bottom
    const top = small ? 118 : 30
    const bottom = small ? 78 : 70
    const k = Math.min(1.2, W / (x1 - x0), (H - top - bottom) / (y1 - y0))
    const t = d3.zoomIdentity
      .translate(W / 2, top + (H - top - bottom) / 2)
      .scale(k)
      .translate(-(x0 + x1) / 2, -(y0 + y1) / 2)
    svg
      .transition()
      .duration(900)
      .call(zoom.transform as any, t)
  }
  const fitTimer = window.setTimeout(fit, 1600)
  window.addCleanup(() => {
    sim.stop()
    clearTimeout(fitTimer)
  })
}

document.addEventListener("nav", () => {
  const section = document.querySelector<HTMLElement>(".landing")
  document.documentElement.classList.toggle("is-landing", !!section)
  if (!section) return
  render(section)
  let t: number | undefined
  const onResize = () => {
    clearTimeout(t)
    t = window.setTimeout(() => render(section), 250)
  }
  window.addEventListener("resize", onResize)
  window.addCleanup(() => window.removeEventListener("resize", onResize))
})
