import { describe, expect, test } from 'vitest'
import type { Scenario } from '../data/contract.ts'
import { parseScenario } from '../data/parse.ts'
import { demoReducer, initialDemoState, type DemoState } from '../state/demoState.ts'
import { specScenario } from '../testing/specExample.ts'
import { sectionViews } from '../view/sections.ts'
import {
  END_CARD,
  actionsToReach,
  coldOpen,
  gainSentence,
  normalTarget,
  pitchSteps,
  reached,
  type PitchTarget,
} from './pitchSteps.ts'

function scenario(change: (scenario: Scenario) => void = () => {}): Scenario {
  const parsed = parseScenario(specScenario())
  change(parsed)
  return parsed
}

function run(state: DemoState, target: PitchTarget): DemoState {
  return actionsToReach(state, target).reduce(demoReducer, state)
}

const OFF = initialDemoState
const ON: DemoState = { ...OFF, layerOn: true }
const PICKED_A: DemoState = { ...ON, pickedSectionId: 'a' }
const EVIDENCE_A: DemoState = { ...PICKED_A, evidenceOpen: true }

describe('actionsToReach', () => {
  test('does nothing when the app is already there', () => {
    expect(actionsToReach(OFF, OFF)).toEqual([])
    expect(actionsToReach(EVIDENCE_A, EVIDENCE_A)).toEqual([])
  })

  test('switching the layer off is one toggle, which also drops the pick and the evidence', () => {
    expect(actionsToReach(EVIDENCE_A, OFF)).toEqual([{ type: 'layerToggled' }])
  })

  test('unpicks by picking the picked section again', () => {
    expect(actionsToReach(PICKED_A, ON)).toEqual([{ type: 'sectionPicked', sectionId: 'a' }])
  })

  test('picks another section in one step', () => {
    expect(actionsToReach(PICKED_A, { ...ON, pickedSectionId: 'b' })).toEqual([
      { type: 'sectionPicked', sectionId: 'b' },
    ])
  })

  test('from scratch to the evidence: layer, pick, then evidence', () => {
    expect(actionsToReach(OFF, EVIDENCE_A)).toEqual([
      { type: 'layerToggled' },
      { type: 'sectionPicked', sectionId: 'a' },
      { type: 'evidenceOpened' },
    ])
  })

  test('closes the evidence and keeps the pick', () => {
    expect(actionsToReach(EVIDENCE_A, PICKED_A)).toEqual([{ type: 'evidenceClosed' }])
  })

  test('evidence needs a pick: a target with evidence and no pick means no evidence', () => {
    expect(normalTarget({ ...ON, evidenceOpen: true })).toEqual(ON)
    expect(run(ON, { ...ON, evidenceOpen: true })).toEqual(ON)
  })

  test('a target with the layer off means no pick and no evidence', () => {
    expect(normalTarget({ layerOn: false, pickedSectionId: 'a', evidenceOpen: true })).toEqual(OFF)
  })

  test('every state reaches every target through the app reducer', () => {
    const states: DemoState[] = [OFF, ON, PICKED_A, EVIDENCE_A, { ...ON, pickedSectionId: 'b' }]
    const targets: PitchTarget[] = [...states, { ...ON, pickedSectionId: 'b', evidenceOpen: true }]
    for (const state of states) {
      for (const target of targets) {
        const result = run(state, target)
        expect(result).toEqual(normalTarget(target))
        expect(reached(result, target)).toBe(true)
      }
    }
  })
})

describe('pitchSteps', () => {
  const real = scenario()
  const steps = pitchSteps(real, sectionViews(real))

  test('eight steps in the order of the story', () => {
    expect(steps.map((step) => step.id)).toEqual([
      'cold-open',
      'valley',
      'damage',
      'ranking',
      'closed',
      'rebuild',
      'evidence',
      'end',
    ])
    expect(steps.map((step) => step.kind)).toEqual([
      'frame',
      'caption',
      'caption',
      'caption',
      'caption',
      'caption',
      'caption',
      'frame',
    ])
  })

  test('each step names the state of the app it needs', () => {
    const byId = Object.fromEntries(steps.map((step) => [step.id, step]))
    const off = { layerOn: false, pickedSectionId: null, evidenceOpen: false }
    const on = { ...off, layerOn: true }
    const top = { ...on, pickedSectionId: 's-01' }
    expect(byId['cold-open'].target).toEqual(off)
    expect(byId.valley.target).toEqual(off)
    expect(byId.damage.target).toEqual(on)
    expect(byId.ranking.target).toEqual(on)
    expect(byId.closed.target).toEqual(top)
    expect(byId.closed.mode).toBe('after')
    expect(byId.rebuild.target).toEqual(top)
    expect(byId.rebuild.mode).toBe('rebuilt')
    expect(byId.evidence.target).toEqual({ ...top, evidenceOpen: true })
    expect(byId.evidence.mode).toBe('rebuilt')
    expect(byId.end.target).toEqual(top)
    expect(byId.ranking.pointsAtBoard).toBe(true)
  })

  test('captions read the scenario', () => {
    const captions = Object.fromEntries(steps.map((step) => [step.id, step.caption]))
    expect(captions.valley).toBe('The roads to District hospital, Klodzko, before the flood.')
    expect(captions.damage).toBe('Copernicus EMS mapped the damage: 1 road section destroyed.')
    expect(captions.ranking).toBe(
      'ReConnect ranks every destroyed section by residents and minutes regained.',
    )
    expect(captions.rebuild).toBe(
      'Rebuild Stronie Slaskie first: 60 estimated residents get their road to the hospital back, and 620 more reach it 14 min sooner.',
    )
    expect(captions.closed).toBe('Section 1 is closed: Stara Morawa and Kletno lose their shortest road.')
    expect(captions.evidence).toBe(
      'Every number traces back to its Copernicus source: EMSR756, GeoEye-1, 2024-09-25.',
    )
    expect(captions.end).toContain(END_CARD.headline)
  })

  // The closed section is what Copernicus graded; only the rebuild is a model.
  test('only the modelled step is marked simulated', () => {
    expect(steps.filter((step) => step.simulated).map((step) => step.id)).toEqual(['rebuild'])
  })

  test('a hand-written sample never says Copernicus observed it', () => {
    const sample = scenario((s) => {
      s.scenario.title += ' (sample data)'
    })
    const captions = Object.fromEntries(
      pitchSteps(sample, sectionViews(sample)).map((step) => [step.id, step.caption]),
    )
    expect(captions.damage).not.toContain('Copernicus EMS mapped')
    expect(captions.damage).toContain('written by hand')
    expect(captions.evidence).not.toContain('Every number traces back')
    expect(captions.evidence).toContain('EMSR756, GeoEye-1, 2024-09-25')
    expect(captions.evidence).toContain('written by hand')
  })

  test('without a destroyed section there is nothing to close, rebuild or trace', () => {
    const empty = scenario((s) => {
      s.sections = []
    })
    const ids = pitchSteps(empty, sectionViews(empty)).map((step) => step.id)
    expect(ids).toEqual(['cold-open', 'valley', 'damage', 'ranking', 'end'])
  })
})

describe('the words of a step', () => {
  test('the cold open takes the title and the summary of the file', () => {
    const opening = coldOpen(
      scenario((s) => {
        s.scenario.title += ' (sample data)'
      }),
    )
    expect(opening.headline).toBe('Flood, Klodzko valley, September 2024.')
    expect(opening.rows).toEqual([
      { value: '310', text: 'estimated residents lost their road to District hospital, Klodzko', mark: 'none' },
      { value: '2,140', text: 'estimated residents drive longer, 14 min on average', mark: 'longer' },
    ])
    expect(opening.question).toBe('Which road do you rebuild first?')
  })

  test('the gain sentence follows the three numbers of if_rebuilt', () => {
    const [view] = sectionViews(scenario())
    const withGain = (restored: number, shorter: number) =>
      gainSentence({
        ...view,
        section: {
          ...view.section,
          if_rebuilt: { residents_access_restored: restored, residents_shorter_drive: shorter, minutes_saved_mean: 9 },
        },
      })
    expect(withGain(1200, 3400)).toBe(
      '1,200 estimated residents get their road to the hospital back, and 3,400 more reach it 9 min sooner.',
    )
    expect(withGain(40, 0)).toBe('40 estimated residents get their road to the hospital back.')
    expect(withGain(0, 150)).toBe('150 estimated residents reach the hospital 9 min sooner on average.')
    expect(withGain(0, 0)).toBe('rebuilding this section alone gives no resident a shorter drive.')
  })
})
