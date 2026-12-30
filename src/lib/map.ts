import { geoEqualEarth, geoOrthographic, geoPath, geoCentroid, geoGraticule10 } from 'd3-geo'
import { select } from 'd3-selection'
import { zoom, zoomIdentity } from 'd3-zoom'
import { feature } from 'topojson-client'
import type { Topology, GeometryCollection } from 'topojson-specification'
import type { FeatureCollection } from 'geojson'
import mapURL from 'world-atlas/countries-50m.json?url'
import iso from 'i18n-iso-countries'

// Approximate country/territory label positions for small islands and places
// grouped under another polygon or absent at Natural Earth's 1:50m scale.
// They locate a country, never the author's address or exact travel position.
const extraCenters: Record<string, [number, number]> = {
  BV: [3.35, -54.42],
  CX: [105.63, -10.49],
  CC: [96.84, -12.16],
  GF: [-53.1, 4],
  GI: [-5.35, 36.14],
  GP: [-61.55, 16.25],
  MQ: [-61, 14.64],
  YT: [45.15, -12.8],
  RE: [55.53, -21.1],
  SJ: [16, 78],
  TK: [-171.8, -9.2],
  TV: [179.2, -8.5],
  UM: [-177.37, 28.2],
  BQ: [-68.27, 12.18],
  XK: [20.9, 42.55],
}

export async function initMap(onPick: (code: string, label: string) => void) {
  const svg = select<SVGSVGElement, unknown>('#world')
  const tip = document.querySelector<HTMLElement>('#hover-place')!
  const res = await fetch(mapURL)
  if (!res.ok) throw Error('Map unavailable')
  const world = (await res.json()) as Topology<{ countries: GeometryCollection }>
  const features = (feature(world, world.objects.countries) as FeatureCollection).features
  const names = new Intl.DisplayNames(document.documentElement.lang, { type: 'region' })
  const countries = features.map((f) => {
    const code = iso.numericToAlpha2(String(f.id)) || (f.properties?.name === 'Kosovo' ? 'XK' : '')
    return {
      shape: f,
      code,
      name: code ? names.of(code)! : String(f.properties?.name || ''),
      center: geoCentroid(f),
    }
  })
  const centers = new Map(countries.map((c) => [c.code, c.center]))
  for (const [code, point] of Object.entries(extraCenters)) centers.set(code, point)
  const water = svg.append('path').attr('class', 'water')
  const grid = svg.append('path').attr('class', 'graticule')
  const land = svg
    .append('g')
    .selectAll('path')
    .data(countries)
    .join('path')
    .on('pointerenter', (_, d) => {
      tip.textContent = d.name
      tip.hidden = false
    })
    .on('pointerleave', () => (tip.hidden = true))
    .on('click', (_, d) => {
      if (d.code) onPick(d.code, d.name)
    })
  const routes = svg.append('g')
  const markers = svg.append('g')
  let pins: string[] = []
  const graticule = geoGraticule10()
  let round = false,
    angle = 0,
    tilt = 0,
    pan = 0,
    scale = 1,
    scheduled = false
  let lines: [number, number][][] = []
  function paint() {
    scheduled = false
    const proj = round ? geoOrthographic().scale(213 * scale) : geoEqualEarth().scale(168 * scale)
    proj
      .translate([480, 230 + pan])
      .rotate([angle, tilt, 0])
      .precision(0.65)
    const path = geoPath(proj)
    const marker = geoPath(proj).pointRadius(4.6)
    markers
      .selectAll('path')
      .data(pins)
      .join('path')
      .attr('class', 'pin')
      .attr('d', (code) => marker({ type: 'Point', coordinates: centers.get(code)! }))
      .on('pointerenter', (_, code) => {
        tip.textContent = names.of(code) || code
        tip.hidden = false
      })
      .on('pointerleave', () => (tip.hidden = true))
      .on('click', (_, code) => onPick(code, names.of(code) || code))
    water.attr('d', path({ type: 'Sphere' }))
    grid.attr('d', path(graticule))
    land.attr('d', (d) => path(d.shape))
    routes
      .selectAll('path')
      .data(lines)
      .join('path')
      .attr('class', 'route')
      .attr('d', (coords) => path({ type: 'LineString', coordinates: coords }))
  }
  let previous = zoomIdentity
  const behavior = zoom<SVGSVGElement, unknown>()
    .scaleExtent([1, 18])
    .clickDistance(4)
    .on('zoom', (event) => {
      const { transform: next } = event
      scale = next.k
      const ratio = scale / previous.k
      const dx = next.x - previous.x * ratio - 480 * (1 - ratio)
      const dy = next.y - previous.y * ratio - 230 * (1 - ratio)
      angle += dx / (scale * (round ? 3.7 : 2.45))
      if (round) tilt = Math.max(-90, Math.min(90, tilt - dy / (3.7 * scale)))
      else pan = Math.max(-225 * (scale - 1), Math.min(225 * (scale - 1), pan * ratio + dy))
      previous = next
      if (!scheduled) {
        scheduled = true
        requestAnimationFrame(paint)
      }
    })
  svg.call(behavior)
  function reset() {
    previous = zoomIdentity
    angle = 0
    tilt = 0
    pan = 0
    svg.call(behavior.transform, zoomIdentity)
  }
  for (const id of ['flat', 'globe'])
    document.getElementById(id)!.onclick = () => {
      round = id === 'globe'
      document.getElementById('globe')!.setAttribute('aria-pressed', String(round))
      document.getElementById('flat')!.setAttribute('aria-pressed', String(!round))
      reset()
    }
  document.getElementById('zoom-in')!.onclick = () => svg.call(behavior.scaleBy, 1.5)
  document.getElementById('zoom-out')!.onclick = () => svg.call(behavior.scaleBy, 1 / 1.5)
  document.getElementById('zoom-reset')!.onclick = reset
  return (codes: Set<string>, chosen: string, pairs: Set<string>) => {
    land.attr(
      'class',
      (d) =>
        'land' + (codes.has(d.code) ? ' visited' : '') + (chosen && chosen === d.code ? ' chosen' : ''),
    )
    pins = Array.from(codes).filter((code) => centers.has(code))
    lines = []
    for (const pair of pairs) {
      const [from, to] = pair.split('-').map((id) => centers.get(id))
      if (from && to) lines.push([from, to])
    }
    paint()
  }
}
