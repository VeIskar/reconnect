import { Suspense, lazy, useEffect, useMemo, useReducer, useState } from 'react'
import type { DemoData } from '../data/contract.ts'
import { MapBoundary } from '../map/MapBoundary.tsx'
import { demoReducer, initialDemoState, type DemoState } from '../state/demoState.ts'
import { isSampleData, sectionViews } from '../view/sections.ts'
import { AnswerBar, Switch, type CompareMode } from './AnswerBar.tsx'
import { EvidenceCard } from './EvidenceCard.tsx'
import { Legend } from './Legend.tsx'
import { Masthead } from './Masthead.tsx'
import { PitchMode } from './PitchMode.tsx'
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

/** The stage laptop opens the screen with `?pitch` in the address to start the story at once. */
function pitchRequested(): boolean {
  return typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('pitch')
}

export function DemoScreen({ data, startAt = initialDemoState }: DemoScreenProps) {
  const { scenario } = data
  const [mapSettled, setMapSettled] = useState(false)
  const [pitching, setPitching] = useState(pitchRequested)
  const [demo, dispatch] = useReducer(demoReducer, startAt)
  // Which state of the picked section the map shows. A new pick always starts rebuilt: the
  // simulation is what the click asks for.
  const [compare, setCompare] = useState<{ sectionId: string | null; mode: CompareMode }>({
    sectionId: null,
    mode: 'rebuilt',
  })
  const sections = useMemo(() => sectionViews(scenario), [scenario])
  const sample = isSampleData(scenario)
  const picked = sections.find((view) => view.section.id === demo.pickedSectionId)
  const mode: CompareMode = compare.sectionId === demo.pickedSectionId ? compare.mode : 'rebuilt'

  function toggleLayer() {
    setCompare({ sectionId: null, mode: 'rebuilt' })
    dispatch({ type: 'layerToggled' })
  }

  function pick(sectionId: string) {
    setCompare({ sectionId: null, mode: 'rebuilt' })
    dispatch({ type: 'sectionPicked', sectionId })
  }

  useEffect(() => {
    const giveUp = setTimeout(() => setMapSettled(true), MAP_PATIENCE_MS)
    return () => clearTimeout(giveUp)
  }, [])

  return (
    <>
      <div className="screen" data-settled={mapSettled}>
        <Masthead scenario={scenario} onPresent={() => setPitching(true)} />
        <div className="stage" data-picked={picked !== undefined}>
          <MapBoundary onFailed={() => setMapSettled(true)}>
            <Suspense fallback={null}>
              <ValleyMap
                data={data}
                sections={sections}
                layerOn={demo.layerOn}
                pickedSectionId={demo.pickedSectionId}
                restored={picked !== undefined && mode === 'rebuilt'}
                onSettled={() => setMapSettled(true)}
              />
            </Suspense>
          </MapBoundary>
          <AnswerBar
            scenario={scenario}
            sections={sections}
            demo={demo}
            picked={picked}
            mode={mode}
            onToggleLayer={toggleLayer}
            onPick={pick}
            onModeChange={(next) => setCompare({ sectionId: demo.pickedSectionId, mode: next })}
            onShowEvidence={() => dispatch({ type: 'evidenceOpened' })}
          />
          <p className="map-attribution">
            © OpenStreetMap contributors · Copernicus EMS © 2024 EU · GHSL, JRC
          </p>
          <Legend
            scenario={scenario}
            sample={sample}
            layerOn={demo.layerOn}
            picked={picked !== undefined}
            restored={picked !== undefined && mode === 'rebuilt'}
          />
        </div>
        <aside aria-label="Damage and repair order" className="panel">
          {demo.layerOn ? (
            <>
              <Switch on onToggle={toggleLayer} />
              <SummaryNumbers summary={scenario.summary} />
              <SectionList sections={sections} pickedSectionId={demo.pickedSectionId} onPick={pick} />
            </>
          ) : (
            <p className="panel__empty">
              Switch on the Copernicus damage layer above the map to rank the roads the flood
              destroyed.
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
      {pitching && mapSettled && (
        <PitchMode
          scenario={scenario}
          sections={sections}
          demo={demo}
          dispatch={dispatch}
          mode={mode}
          setMode={(next) => setCompare({ sectionId: demo.pickedSectionId, mode: next })}
          onExit={() => setPitching(false)}
        />
      )}
      {!mapSettled && <LoadingScreen belowMasthead />}
    </>
  )
}
