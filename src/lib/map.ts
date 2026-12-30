import { geoEqualEarth, geoOrthographic, geoPath, geoCentroid, geoGraticule10 } from 'd3-geo'
import { select } from 'd3-selection'
import { zoom, zoomIdentity } from 'd3-zoom'
import { feature } from 'topojson-client'
import type { Topology, GeometryCollection } from 'topojson-specification'
import type { FeatureCollection } from 'geojson'
import mapURL from 'world-atlas/countries-50m.json?url'
import iso from 'i18n-iso-countries'

export async function initMap(onPick: (code: string, label: string) => void) {
  const svg = select<SVGSVGElement, unknown>('#world')
  const tip = document.querySelector<HTMLElement>('#hover-place')!
  const res = await fetch(mapURL)
  if (!res.ok) throw Error('Map unavailable')
  const world = (await res.json()) as Topology<{ countries: GeometryCollection }>
  const features = (feature(world, world.objects.countries) as FeatureCollection).features
  const names = new Intl.DisplayNames(document.documentElement.lang, { type: 'region' })
  const countries = features.map((f) => {
    const code = iso.numericToAlpha2(String(f.id)) || ''
    return {
      shape: f,
      code,
      name: code ? names.of(code)! : String(f.properties?.name || ''),
      center: geoCentroid(f),
    }
  })
  const centers = new Map(countries.map((c) => [c.code, c.center]))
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
    lines = []
    for (const pair of pairs) {
      const [from, to] = pair.split('-').map((id) => centers.get(id))
      if (from && to) lines.push([from, to])
    }
    paint()
  }
}
