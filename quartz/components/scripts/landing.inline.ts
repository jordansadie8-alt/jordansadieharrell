import * as d3 from "d3"

type N = d3.SimulationNodeDatum & {
  id: string
  label: string
  href: string
  kind: "hub" | "img" | "dot"
  img?: string
  hub?: string
  loose?: boolean
  r: number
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
  const W = stage.clientWidth
  const H = stage.clientHeight
  const small = W < 700
  const nodes: N[] = data.nodes.map((n: any) => ({
    ...n,
    r: n.kind === "hub" ? (small ? 30 : 46) : n.kind === "img" ? (n.loose ? 13 : 17) : 3.5,
  }))
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const links = data.links.filter((l: any) => byId.has(l.source) && byId.has(l.target))

  // hubs start on a ring so the map opens out like a flower
  const hubs = nodes.filter((n) => n.kind === "hub")
  hubs.forEach((h, i) => {
    const a = (i / hubs.length) * Math.PI * 2 - Math.PI / 2
    h.x = W / 2 + Math.cos(a) * W * 0.3
    h.y = H / 2 + Math.sin(a) * H * 0.3
  })
  nodes.forEach((n) => {
    if (n.kind !== "hub") {
      const h = byId.get(n.hub!)
      n.x = (h?.x ?? W / 2) + (Math.random() - 0.5) * 80
      n.y = (h?.y ?? H / 2) + (Math.random() - 0.5) * 80
    }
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
    .attr("class", (l: any) => (l.hub ? "hub-link" : "note-link"))

  const node = world
    .append("g")
    .selectAll<SVGGElement, N>("g")
    .data(nodes)
    .join("g")
    .attr("class", (d) => `lm-node ${d.kind}`)
    .style("cursor", "pointer")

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
    .filter((d) => d.kind === "dot")
    .append("circle")
    .attr("r", (d) => d.r)
  node
    .filter((d) => d.kind === "hub")
    .append("circle")
    .attr("r", (d) => d.r)
  node
    .filter((d) => d.kind === "hub")
    .append("text")
    .attr("text-anchor", "middle")
    .attr("dy", "0.35em")
    .style("font-size", small ? "8px" : "11px")
    .text((d) => d.label)

  const tip = d3.select(stage).append("div").attr("class", "lm-tip")

  const sim = d3
    .forceSimulation(nodes)
    .force(
      "link",
      d3
        .forceLink(links)
        .id((d: any) => d.id)
        .distance((l: any) => (l.hub ? (small ? 55 : 85) : 60))
        .strength((l: any) => (l.hub ? 0.5 : 0.04)),
    )
    .force(
      "charge",
      d3.forceManyBody().strength((d: any) => (d.kind === "hub" ? (small ? -500 : -900) : -22)),
    )
    .force(
      "collide",
      d3.forceCollide().radius((d: any) => d.r + 2),
    )
    .force("x", d3.forceX(W / 2).strength(small ? 0.14 : 0.03))
    .force("y", d3.forceY(H / 2).strength(small ? 0.015 : 0.04))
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
    .scaleExtent([0.4, 4])
    .on("zoom", (e) => world.attr("transform", e.transform))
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
    const pad = 70
    const x0 = Math.min(...xs) - pad,
      x1 = Math.max(...xs) + pad
    const y0 = Math.min(...ys) - pad,
      y1 = Math.max(...ys) + pad
    const k = Math.min(1.2, W / (x1 - x0), (H - 120) / (y1 - y0))
    const t = d3.zoomIdentity
      .translate(W / 2, H / 2 - 20)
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
