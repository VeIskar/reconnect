import type { SectionView } from '../view/sections.ts'
import type { CompareMode } from './RebuildEffect.tsx'

type MapModeProps = {
  layerOn: boolean
  picked: SectionView | undefined
  mode: CompareMode
}

/**
 * Which state of the road network the map is drawing, at its top right. The words carry it;
 * the colour and the dashed edge of the simulated state only agree, so a photo of the map
 * alone still tells a simulation from what was mapped after the flood.
 */
export function MapMode({ layerOn, picked, mode }: MapModeProps) {
  const simulated = picked !== undefined && mode === 'rebuilt'
  const comparing = picked !== undefined && mode === 'compare'
  const state = !layerOn ? 'before' : comparing ? 'compare' : simulated ? 'simulated' : 'after'
  return (
    <p className="map-mode" data-state={state}>
      <span className="map-mode__dot" aria-hidden="true" />
      {state === 'before' && 'Roads before the flood'}
      {state === 'after' && 'After the flood'}
      {state === 'simulated' && `Simulation: section ${picked?.section.rank} rebuilt`}
      {state === 'compare' && `Compare: after the flood and section ${picked?.section.rank} rebuilt (simulated)`}
    </p>
  )
}
