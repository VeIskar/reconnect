import { Suspense, lazy, useEffect, useMemo, useReducer, useState } from 'react'
import type { DemoData } from '../data/contract.ts'
import { MapBoundary } from '../map/MapBoundary.tsx'
import { demoReducer, initialDemoState, type DemoState } from '../state/demoState.ts'
import { isSampleData, sectionViews } from '../view/sections.ts'
import { EvidenceCard } from './EvidenceCard.tsx'
import { LayerSwitch } from './LayerSwitch.tsx'
import { Legend } from './Legend.tsx'
import { Masthead } from './Masthead.tsx'
import { MapMode } from './MapMode.tsx'
import { PitchMode } from './PitchMode.tsx'
import { RebuildEffect, type CompareMode } from './RebuildEffect.tsx'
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

/** What the panel says before the layer is on: the three steps of the demo, in order. */
function FirstSteps() {
  return (
    <section aria-labelledby="steps-heading" className="steps reveal">
      <h2 id="steps-heading" className="eyebrow">
        How to read this map
      </h2>
      <p className="steps__lead">
        The map shows the roads as they were before the flood. Switch the layer on to see
        what the flood changed and which destroyed section to rebuild first.
      </p>
      <ol className="steps__list">
        <li>
          <span className="steps__n" aria-hidden="true">1</span>
          <span>
            <strong>See the damage.</strong> Closed sections, warnings and roads nobody observed.
          </span>
        </li>
        <li>
          <span className="steps__n" aria-hidden="true">2</span>
          <span>
            <strong>Pick a section.</strong> The list puts the one that helps most residents first.
          </span>
        </li>
        <li>
          <span className="steps__n" aria-hidden="true">3</span>
          <span>
            <strong>Simulate the rebuild.</strong> Compare the network after the flood with the
            same road reopened, and open the evidence.
          </span>
        </li>
      </ol>
    </section>
  )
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
                compare={picked !== undefined && mode === 'compare'}
                onSettled={() => setMapSettled(true)}
              />
            </Suspense>
          </MapBoundary>
          <MapMode layerOn={demo.layerOn} picked={picked} mode={mode} />
          {sample && <p className="map-sample-mark">Sample data, written by hand</p>}
          <Legend
            layerOn={demo.layerOn}
            picked={picked !== undefined}
            restored={picked !== undefined && mode === 'rebuilt'}
          />
          {picked !== undefined && (
            <RebuildEffect
              key={picked.section.id}
              view={picked}
              sample={sample}
              mode={mode}
              onModeChange={(next) => setCompare({ sectionId: picked.section.id, mode: next })}
              onShowEvidence={() => dispatch({ type: 'evidenceOpened' })}
            />
          )}
        </div>
        <aside aria-label="Damage and repair order" className="panel">
          <LayerSwitch
            scenario={scenario}
            sample={sample}
            on={demo.layerOn}
            onToggle={() => {
              setCompare({ sectionId: null, mode: 'rebuilt' })
              dispatch({ type: 'layerToggled' })
            }}
          />
          {demo.layerOn ? (
            <>
              <SummaryNumbers summary={scenario.summary} sample={sample} />
              <SectionList
                sections={sections}
                pickedSectionId={demo.pickedSectionId}
                sample={sample}
                onPick={(sectionId) => {
                  setCompare({ sectionId: null, mode: 'rebuilt' })
                  dispatch({ type: 'sectionPicked', sectionId })
                }}
              />
            </>
          ) : (
            <FirstSteps />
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
      {!mapSettled && <LoadingScreen />}
    </>
  )
}
