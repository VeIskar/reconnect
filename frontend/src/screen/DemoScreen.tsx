import { Suspense, lazy, useEffect, useMemo, useReducer, useState } from 'react'
import type { DemoData } from '../data/contract.ts'
import { MapBoundary } from '../map/MapBoundary.tsx'
import { demoReducer, initialDemoState, type DemoState } from '../state/demoState.ts'
import { isSampleData, sectionViews } from '../view/sections.ts'
import { EvidenceCard } from './EvidenceCard.tsx'
import { LayerSwitch } from './LayerSwitch.tsx'
import { Legend } from './Legend.tsx'
import { Masthead } from './Masthead.tsx'
import { RebuildEffect } from './RebuildEffect.tsx'
import { SectionList } from './SectionList.tsx'
import { LoadingScreen } from './StatusScreens.tsx'
import { SummaryNumbers } from './SummaryNumbers.tsx'

// The map library is most of the bundle and needs a browser; loading it on its own keeps
// the first paint light and lets the rest of the screen render where there is no WebGL.
const ValleyMap = lazy(() => import('../map/ValleyMap.tsx'))

// How long the screen waits for the first map frame before it shows itself anyway: a slow
// or broken canvas must never hold back the numbers.
const MAP_PATIENCE_MS = 4000

type DemoScreenProps = {
  data: DemoData
  /** Where the flow starts; the app always starts it at the beginning. */
  startAt?: DemoState
}

export function DemoScreen({ data, startAt = initialDemoState }: DemoScreenProps) {
  const { scenario } = data
  const [mapSettled, setMapSettled] = useState(false)
  const [demo, dispatch] = useReducer(demoReducer, startAt)
  const sections = useMemo(() => sectionViews(scenario), [scenario])
  const sample = isSampleData(scenario)
  const picked = sections.find((view) => view.section.id === demo.pickedSectionId)

  useEffect(() => {
    const giveUp = setTimeout(() => setMapSettled(true), MAP_PATIENCE_MS)
    return () => clearTimeout(giveUp)
  }, [])

  return (
    <>
      <div
        className="screen grid h-full grid-cols-[minmax(0,1fr)_27rem] grid-rows-[auto_minmax(0,1fr)]"
        data-settled={mapSettled}
      >
        <div className="col-span-2">
          <Masthead scenario={scenario} />
        </div>
        <div className="relative min-h-0">
          <MapBoundary onFailed={() => setMapSettled(true)}>
            <Suspense fallback={null}>
              <ValleyMap
                data={data}
                sections={sections}
                layerOn={demo.layerOn}
                pickedSectionId={demo.pickedSectionId}
                onSettled={() => setMapSettled(true)}
              />
            </Suspense>
          </MapBoundary>
          {sample && <p className="map-sample-mark">Sample data, written by hand</p>}
          <Legend layerOn={demo.layerOn} picked={picked !== undefined} />
          {picked !== undefined && (
            <RebuildEffect
              key={picked.section.id}
              view={picked}
              sample={sample}
              onShowEvidence={() => dispatch({ type: 'evidenceOpened' })}
            />
          )}
        </div>
        <aside
          aria-label="Damage and repair order"
          className="flex min-h-0 flex-col gap-3.5 border-l border-rule bg-surface px-5 py-4"
        >
          <LayerSwitch
            scenario={scenario}
            sample={sample}
            on={demo.layerOn}
            onToggle={() => dispatch({ type: 'layerToggled' })}
          />
          {demo.layerOn ? (
            <>
              <SummaryNumbers summary={scenario.summary} sample={sample} />
              <SectionList
                sections={sections}
                pickedSectionId={demo.pickedSectionId}
                sample={sample}
                onPick={(sectionId) => dispatch({ type: 'sectionPicked', sectionId })}
              />
            </>
          ) : (
            <p className="px-1 text-base leading-relaxed text-ink-soft">
              The map shows the roads as they were before the flood. Switch the layer on to see
              what the flood changed and which destroyed section to rebuild first.
            </p>
          )}
        </aside>
      </div>
      {picked !== undefined && demo.evidenceOpen && (
        <EvidenceCard
          view={picked}
          sample={sample}
          onClose={() => dispatch({ type: 'evidenceClosed' })}
        />
      )}
      {!mapSettled && <LoadingScreen />}
    </>
  )
}
