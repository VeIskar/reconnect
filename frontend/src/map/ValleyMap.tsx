import {
  Map as MapLibreMap,
  Marker,
  ScaleControl,
  setWorkerUrl,
  type LngLatBoundsLike,
  type PaddingOptions,
  type PositionAnchor,
} from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
// MapLibre 6 looks for its worker next to its own module. Vite moves that module, so the
// worker is named here; `?url` makes the bundler ship the file and hand back its address.
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { DemoData, LonLat, Place } from '../data/contract.ts'
import { whole } from '../view/format.ts'
import type { SectionView } from '../view/sections.ts'
import {
  boundsOf,
  damageCollections,
  focusPoints,
  labelledUnobserved,
  midpoint,
  overviewPoints,
  type Bounds,
} from './mapData.ts'
import {
  DAMAGE_OPACITY,
  MAP_COLORS,
  PICKED_LAYER,
  SOURCE,
  WARNING_IMAGE,
  damageLayers,
  pickedFilter,
  pickedLayer,
  roadLayers,
  valleyStyle,
} from './mapStyle.ts'

setWorkerUrl(workerUrl)

const REVEAL_MS = 320
const CAMERA_MS = 1100
const UNOBSERVED_LABELS = 3

// Room for what lies over the map: place names run to the right of their dots, the legend
// covers the bottom edge, and when a section is picked the rebuild panel covers the top.
// The overview keeps the hospital well below the top edge: its name needs the air, and in
// headless Chromium the top 90 px of the canvas lost late draw calls in full-window
// screenshots at 1280x720 (the WebGL buffer had them; see PROGRESS.web.md).
type Margins = Required<PaddingOptions>

const OVERVIEW_PADDING: Margins = { top: 120, bottom: 130, left: 56, right: 150 }
const FOCUS_PADDING: Margins = { top: 250, bottom: 180, left: 110, right: 330 }
const FOCUS_MAX_ZOOM = 13

// The size of the interface text against its 16 px base (index.css lets it grow with the
// window). Everything the map measures in pixels is multiplied by it, so lines, signs and
// margins keep their proportion to the words on a larger screen.
function interfaceScale(): number {
  return parseFloat(getComputedStyle(document.documentElement).fontSize) / 16
}

function scaled(padding: Margins, scale: number): Margins {
  return {
    top: padding.top * scale,
    bottom: padding.bottom * scale,
    left: padding.left * scale,
    right: padding.right * scale,
  }
}

// The warning sign of a damaged stretch, drawn here because the style has no sprite to
// fetch one from. Twice the size it is shown at, so it stays sharp.
function warningSign(filled: boolean): ImageData {
  const size = 48
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (context === null) throw new Error('this browser cannot draw the warning sign')
  context.beginPath()
  context.moveTo(size / 2, 7)
  context.lineTo(size - 6, size - 8)
  context.lineTo(6, size - 8)
  context.closePath()
  context.lineJoin = 'round'
  context.lineWidth = 11
  context.strokeStyle = MAP_COLORS.ground
  context.stroke()
  context.fillStyle = filled ? MAP_COLORS.warning : MAP_COLORS.ground
  context.fill()
  context.lineWidth = 5
  context.strokeStyle = MAP_COLORS.warning
  context.stroke()
  return context.getImageData(0, 0, size, size)
}

export type ValleyMapProps = {
  data: DemoData
  /** In `rank` order. */
  sections: SectionView[]
  layerOn: boolean
  pickedSectionId: string | null
  /** Called once, when the first frame with every road is on screen or the map gave up. */
  onSettled: () => void
}

function reducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// How far the view may be dragged: the valley plus its own width and height on every side.
function roamingBounds([west, south, east, north]: Bounds): LngLatBoundsLike {
  const width = east - west
  const height = north - south
  return [west - width, south - height, east + width, north + height]
}

type MapMarkerProps = {
  map: MapLibreMap
  at: LonLat
  anchor: PositionAnchor
  /** Markers with a higher level are drawn over the others. */
  level: number
  children: ReactNode
}

// MapLibre keeps the element over its coordinate; React fills it through a portal, so a
// marker is styled and updated like any other part of the screen.
function MapMarker({ map, at, anchor, level, children }: MapMarkerProps) {
  const [element] = useState(() => document.createElement('div'))
  const [lon, lat] = at

  const marker = useRef<Marker | null>(null)

  useEffect(() => {
    const created = new Marker({ element, anchor }).setLngLat([lon, lat]).addTo(map)
    marker.current = created
    return () => {
      marker.current = null
      created.remove()
    }
  }, [map, element, anchor, lon, lat])

  // Every marker is its own stacking context, so the order has to be set on the marker
  // element itself: `map-level-N` in index.css. The marker stays where it is while its
  // level changes; taking it out of the document and putting it back made the browser draw
  // its text softer than before.
  useEffect(() => {
    marker.current?.addClassName(`map-level-${level}`)
    return () => marker.current?.removeClassName(`map-level-${level}`)
  }, [map, element, anchor, lon, lat, level])

  return createPortal(children, element)
}

function PlaceLabel({ place, behindPicked }: { place: Place; behindPicked: boolean }) {
  return (
    <div className="map-place" data-access={place.access} data-behind-picked={behindPicked}>
      <span className="map-place__dot" />
      <span className="map-place__text">
        <span className="map-place__name">{place.name}</span>
        {behindPicked && (
          <span className="map-place__detail">
            {whole(place.residents)} estimated residents
            <br />
            {place.minutes_after === null
              ? `No road access now, ${place.minutes_before} min before the flood`
              : `${place.minutes_after} min now, ${place.minutes_before} min before the flood`}
          </span>
        )}
      </span>
    </div>
  )
}

export default function ValleyMap({
  data,
  sections,
  layerOn,
  pickedSectionId,
  onSettled,
}: ValleyMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<MapLibreMap | null>(null)
  const cameraOnSection = useRef<string | null>(null)
  const scale = useRef(1)
  const settled = useEffectEvent(onSettled)

  useEffect(() => {
    const container = containerRef.current
    if (container === null) return

    const overview = boundsOf(overviewPoints(data))
    const size = interfaceScale()
    scale.current = size
    // Without a WebGL context this constructor throws; MapBoundary shows what is left.
    const created = new MapLibreMap({
      container,
      style: valleyStyle(),
      bounds: overview,
      fitBoundsOptions: { padding: scaled(OVERVIEW_PADDING, size) },
      maxBounds: roamingBounds(overview),
      maxZoom: 16,
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      renderWorldCopies: false,
      fadeDuration: 0,
      locale: { 'Map.Title': 'Map of the valley roads' },
    })
    created.touchZoomRotate.disableRotation()
    created.addControl(new ScaleControl({ maxWidth: 110 * size, unit: 'metric' }), 'bottom-right')
    cameraOnSection.current = null

    created.once('load', () => {
      const damage = damageCollections(data.scenario)
      created.addSource(SOURCE.basemap, { type: 'geojson', data: data.basemap })
      created.addSource(SOURCE.unobserved, { type: 'geojson', data: damage.unobserved })
      created.addSource(SOURCE.warnings, { type: 'geojson', data: damage.warnings })
      created.addSource(SOURCE.warningPoints, { type: 'geojson', data: damage.warningPoints })
      created.addSource(SOURCE.sections, { type: 'geojson', data: damage.sections })
      created.addImage(WARNING_IMAGE.damaged, warningSign(true), { pixelRatio: 2 })
      created.addImage(WARNING_IMAGE.possible, warningSign(false), { pixelRatio: 2 })
      const reveal = reducedMotion() ? 0 : REVEAL_MS
      for (const layer of [...roadLayers(size), ...damageLayers(reveal, size)]) {
        created.addLayer(layer)
      }
      created.addLayer(pickedLayer(size), 'sections-casing')
      setMap(created)
      created.once('idle', settled)
    })

    return () => {
      setMap(null)
      created.remove()
    }
  }, [data])

  useEffect(() => {
    if (map === null) return
    for (const [layer, properties] of Object.entries(DAMAGE_OPACITY)) {
      for (const property of properties) {
        map.setPaintProperty(layer, property, layerOn ? 1 : 0)
      }
    }
  }, [map, layerOn])

  useEffect(() => {
    if (map === null) return
    map.setFilter(PICKED_LAYER, pickedFilter(pickedSectionId))

    // The camera moves only when the pick changes, never on the first frame: the view the
    // map opened with is already the overview.
    if (cameraOnSection.current === pickedSectionId) return
    cameraOnSection.current = pickedSectionId
    const picked = sections.find((view) => view.section.id === pickedSectionId)
    if (picked === undefined) {
      map.fitBounds(boundsOf(overviewPoints(data)), {
        padding: scaled(OVERVIEW_PADDING, scale.current),
        duration: CAMERA_MS,
      })
    } else {
      map.fitBounds(boundsOf(focusPoints(picked)), {
        padding: scaled(FOCUS_PADDING, scale.current),
        maxZoom: FOCUS_MAX_ZOOM,
        duration: CAMERA_MS,
      })
    }
  }, [map, data, sections, pickedSectionId])

  const { scenario } = data
  const picked = sections.find((view) => view.section.id === pickedSectionId)
  const behindPicked = new Set(picked?.places.map((place) => place.id))

  return (
    <div className="valley-map" data-layer={layerOn ? 'on' : 'off'}>
      <div ref={containerRef} className="valley-map__canvas" />
      {map !== null && (
        <>
          {scenario.places.map((place) => (
            <MapMarker
              key={place.id}
              map={map}
              at={[place.lon, place.lat]}
              anchor="top-left"
              level={behindPicked.has(place.id) ? 4 : 1}
            >
              <PlaceLabel place={place} behindPicked={behindPicked.has(place.id)} />
            </MapMarker>
          ))}
          {layerOn &&
            labelledUnobserved(scenario, UNOBSERVED_LABELS).map((road) => (
              <MapMarker
                key={road.id}
                map={map}
                at={midpoint(road.geometry)}
                anchor="bottom"
                level={2}
              >
                <div className="map-unobserved">{road.label}, assumed open</div>
              </MapMarker>
            ))}
          {layerOn &&
            sections.map(({ section }) => (
              <MapMarker
                key={section.id}
                map={map}
                at={midpoint(section.geometry)}
                anchor="right"
                level={section.id === pickedSectionId ? 6 : 3}
              >
                <div className="map-section" data-picked={section.id === pickedSectionId}>
                  <span className="map-section__badge">{section.rank}</span>
                  <span className="map-section__lead" />
                </div>
              </MapMarker>
            ))}
          <MapMarker
            map={map}
            at={[scenario.target.lon, scenario.target.lat]}
            anchor="left"
            level={5}
          >
            <div className="map-target">
              <span className="map-target__sign" aria-hidden="true">
                H
              </span>
              <span className="map-target__name">{scenario.target.name}</span>
            </div>
          </MapMarker>
        </>
      )}
    </div>
  )
}
