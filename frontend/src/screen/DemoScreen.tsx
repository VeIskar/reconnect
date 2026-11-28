import { Suspense, lazy, useEffect, useMemo, useReducer, useState } from 'react'
import type { DemoData } from '../data/contract.ts'
import { MapBoundary } from '../map/MapBoundary.tsx'
import type { MapStory } from '../map/ValleyMap.tsx'
import { demoReducer, initialDemoState, type DemoState } from '../state/demoState.ts'
import { defaultPlan, planChoices, planView, type PlanChoice } from '../view/plans.ts'
import { isSampleData, sectionViews } from '../view/sections.ts'
import { HelpBand } from '../help/HelpBand.tsx'
import { HelpTab } from '../help/HelpTab.tsx'
import type { UseCaseId } from '../help/types.ts'
import { USE_CASES } from '../help/useCases.ts'
import { helpView, sessionFor, withAssumptions, withConditions, type HelpSession } from '../help/view.ts'
import { AnswerBar, Switch, type CompareMode } from './AnswerBar.tsx'
import { PlanPanel } from './PlanPanel.tsx'
import { EvidenceCard } from './EvidenceCard.tsx'
import { Legend } from './Legend.tsx'
import { Masthead } from './Masthead.tsx'
import { PitchMode } from './PitchMode.tsx'
import { SectionList } from './SectionList.tsx'
import { LoadingScreen } from './StatusScreens.tsx'
import { SummaryNumbers } from './SummaryNumbers.tsx'
import { initialTab, type Tab } from './tabs.ts'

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
  const choices = useMemo(() => planChoices(scenario), [scenario])
  const hasPlans = choices.length > 0
  // One job per tab: the damage and the ranking, the repair plan, help for the cut-off places,
  // the sources. The damage tab is the default (the locked acceptance test walks it); `?tab=`
  // opens another, and every other tab shows the damage layer.
  const [tab, setTab] = useState<Tab>(() =>
    initialTab(typeof window === 'undefined' ? '' : window.location.search, hasPlans),
  )
  const [demo, dispatch] = useReducer(demoReducer, startAt, (state) =>
    tab !== 'damage' && !state.layerOn ? { ...state, layerOn: true } : state,
  )
  // Which state of the picked section the map shows. A new pick always starts rebuilt: the
  // simulation is what the click asks for.
  const [compare, setCompare] = useState<{ sectionId: string | null; mode: CompareMode }>({
    sectionId: null,
    mode: 'rebuilt',
  })
  const sections = useMemo(() => sectionViews(scenario), [scenario])
  const sample = isSampleData(scenario)
  const picked = sections.find((view) => view.section.id === demo.pickedSectionId)
  // The repair plan shown while no single section is picked: the file's smallest plan that
  // gives as much as rebuilding all, until the switch picks another.
  const [planChoice, setPlanChoice] = useState<PlanChoice | null>(() => defaultPlan(scenario))
  const plan = planChoice === null ? null : planView(scenario, planChoice)
  const planTab = tab === 'plan' && hasPlans && demo.layerOn
  // What the map tells: the picked section, else the plan on the switch; without either the
  // map keeps its own default (the first of the ranking).
  const story: MapStory | undefined =
    planTab && plan !== null
      ? { sectionIds: plan.sectionIds, placeIds: plan.placeIds, effect: plan.effect }
      : picked !== undefined
        ? { sectionIds: [picked.section.id], placeIds: picked.section.place_ids, effect: picked.section.if_rebuilt }
        : undefined
  const mode: CompareMode = planTab
    ? compare.sectionId === null ? compare.mode : 'rebuilt'
    : compare.sectionId === demo.pickedSectionId ? compare.mode : 'rebuilt'

  // The help tab: a use case sets the assumptions and conditions; the drawer changes them. The
  // result before the last change is kept, so each card can say what that change did.
  const [help, setHelp] = useState<HelpSession>(() => sessionFor('wot-two-villages'))
  const helpNow = useMemo(
    () => helpView(scenario, help.state, help.conditions, help.previous, help.useCaseId),
    [scenario, help],
  )
  const helpTab = tab === 'help' && demo.layerOn

  function chooseUseCase(id: UseCaseId) {
    // A new use case is a new question, not a change of the last one: no "since your last
    // change" line until the drawer moves something. It also sets which block leads the panel.
    setHelp(sessionFor(id))
  }

  function openTab(next: Tab) {
    if ((next === 'plan' || next === 'help') && !demo.layerOn) dispatch({ type: 'layerToggled' })
    if (next === 'plan') setCompare({ sectionId: null, mode: 'rebuilt' })
    setTab(next)
  }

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
        <div role="tablist" aria-label="Views of the scenario" className="tabs">
          {(
            [
              ['damage', '1', 'The damage'],
              ...(hasPlans ? [['plan', '2', 'Repair plan']] : []),
              ['help', hasPlans ? '3' : '2', 'Help for cut-off villages'],
              ['sources', hasPlans ? '4' : '3', 'Sources and method'],
            ] as [Tab, string, string][]
          ).map(([id, number, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`tab-${id}`}
              aria-selected={tab === id}
              aria-controls={`panel-${id}`}
              onClick={() => openTab(id)}
              className="tabs__tab"
            >
              <span className="tabs__n" aria-hidden="true">
                {number}
              </span>
              {label}
            </button>
          ))}
        </div>
        <div className="stage" data-picked={picked !== undefined}>
          <MapBoundary onFailed={() => setMapSettled(true)}>
            <Suspense fallback={null}>
              <ValleyMap
                data={data}
                sections={sections}
                layerOn={demo.layerOn}
                pickedSectionId={demo.pickedSectionId}
                restored={story !== undefined && mode === 'rebuilt'}
                compare={story !== undefined && mode === 'compare'}
                story={story}
                help={helpTab ? { places: helpNow.places } : null}
                onSettled={() => setMapSettled(true)}
              />
            </Suspense>
          </MapBoundary>
          {tab === 'help' ? (
            <HelpBand view={helpNow} useCases={USE_CASES} onUseCase={chooseUseCase} />
          ) : (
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
            plan={planTab ? plan : null}
            planChoices={choices}
            view={planTab ? 'plan' : tab === 'sources' ? 'sources' : 'damage'}
            onSeePlan={hasPlans ? () => openTab('plan') : undefined}
            onPlanChange={(next) => {
              setPlanChoice(next)
              setCompare({ sectionId: null, mode: 'rebuilt' })
            }}
          />
          )}
          <p className="map-attribution">
            © OpenStreetMap contributors · Copernicus EMS © 2024 EU · GHSL, JRC
          </p>
        </div>
        <aside aria-label="Damage and repair order" className="panel">
          <div role="tabpanel" id="panel-damage" aria-labelledby="tab-damage" hidden={tab !== 'damage' && !(tab === 'plan' && !planTab)} className="panel__tab">
          {demo.layerOn ? (
            <>
              <Switch on onToggle={toggleLayer} />
              <SummaryNumbers summary={scenario.summary} source={sample ? undefined : scenario.sources[0]} />
              <SectionList
                sections={sections}
                pickedSectionId={demo.pickedSectionId}
                planSectionIds={plan?.sectionIds ?? []}
                onPick={pick}
              />
            </>
          ) : (
            <p className="panel__empty">
              Switch on the Copernicus damage layer above the map to rank the roads the flood
              destroyed.
            </p>
          )}
          </div>
          {hasPlans && (
            <div role="tabpanel" id="panel-plan" aria-labelledby="tab-plan" hidden={!planTab} className="panel__tab">
              <p className="panel__label">Show on the map</p>
            <div role="group" aria-label="Show the road network" className="map-modes map-modes--panel">
              {(
                [
                  ['after', 'After the flood'],
                  ['compare', 'Compare'],
                  ['rebuilt', 'Rebuilt'],
                ] as [CompareMode, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={mode === id}
                  onClick={() => setCompare({ sectionId: null, mode: id })}
                  className="map-modes__option"
                >
                  {label}
                </button>
              ))}
            </div>
              {plan !== null && <PlanPanel scenario={scenario} sections={sections} plan={plan} />}
            </div>
          )}
          <div role="tabpanel" id="panel-help" aria-labelledby="tab-help" hidden={tab !== 'help'} className="panel__tab">
            <HelpTab
              view={helpNow}
              lead={help.lead}
              conditions={help.conditions}
              onStateChange={(patch) => setHelp((now) => withAssumptions(now, patch, helpNow.result))}
              onConditionsChange={(patch) => setHelp((now) => withConditions(now, patch))}
            />
          </div>
          <div role="tabpanel" id="panel-sources" aria-labelledby="tab-sources" hidden={tab !== 'sources'} className="panel__tab">
            <Legend
              scenario={scenario}
              sample={sample}
              layerOn={demo.layerOn}
              picked={picked !== undefined}
              restored={picked !== undefined && mode === 'rebuilt'}
            />
          </div>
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
          setPlan={(next) => {
            setPlanChoice(next)
            openTab('plan')
          }}
          setTab={openTab}
          setHelp={(id) => {
            // The step itself switches the layer on: only the tab and the use case change here.
            chooseUseCase(id)
            setTab('help')
          }}
          onExit={() => setPitching(false)}
        />
      )}
      {!mapSettled && <LoadingScreen belowMasthead />}
    </>
  )
}
