import { describe, expect, test } from 'vitest'
import type { IfRebuilt, Scenario } from '../data/contract.ts'
import { parseScenario } from '../data/parse.ts'
import { demoReducer, initialDemoState, type DemoState } from '../state/demoState.ts'
import { specScenario } from '../testing/specExample.ts'
import realScenarioSource from '../../../data/processed/scenario.json?raw'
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

  test('a file without plans closes, rebuilds and traces its top section', () => {
    expect(steps.map((step) => step.id)).toEqual(['cold-open', 'damage', 'closed', 'rebuild', 'evidence', 'help-wot', 'help-no-power', 'end'])
    expect(steps.map((step) => step.kind)).toEqual(['frame', 'caption', 'caption', 'caption', 'caption', 'caption', 'caption', 'frame'])
  })

  test('each step names the state of the app it needs', () => {
    const byId = Object.fromEntries(steps.map((step) => [step.id, step]))
    const off = { layerOn: false, pickedSectionId: null, evidenceOpen: false }
    const on = { ...off, layerOn: true }
    const top = { ...on, pickedSectionId: 's-01' }
    expect(byId['cold-open'].target).toEqual(off)
    expect(byId.damage.target).toEqual(on)
    expect(byId.closed.target).toEqual(top)
    expect(byId.closed.mode).toBe('after')
    expect(byId.rebuild.target).toEqual(top)
    expect(byId.rebuild.mode).toBe('rebuilt')
    expect(byId.evidence.target).toEqual({ ...top, evidenceOpen: true })
    // The evidence is about the observed damage: the network is shown after the flood.
    expect(byId.evidence.mode).toBe('after')
    expect(byId.end.target).toEqual(top)
  })

  test('captions read the scenario', () => {
    const captions = Object.fromEntries(steps.map((step) => [step.id, step.caption]))
    expect(captions['cold-open']).toBe(
      '310 estimated residents have no modelled road to the district hospital in Klodzko.',
    )
    expect(captions.damage).toBe('Copernicus EMS graded 1 road section destroyed: GeoEye-1, 25 Sep 2024.')
    expect(captions.rebuild).toBe(
      'Rebuild Stronie Slaskie first: 60 estimated residents regain a modelled road, and 620 more have a modelled drive 14 min shorter.',
    )
    expect(captions.closed).toBe('Section 1 is closed: Stara Morawa and Kletno lose their shortest road.')
    expect(captions.evidence).toBe('The damage traces back to Copernicus EMS: EMSR756, GeoEye-1, 25 Sep 2024.')
    expect(captions.end).toContain(END_CARD.headline)
  })

  // The closed section is what Copernicus graded; only the rebuild is a model.
  test('only the modelled steps are marked simulated', () => {
    expect(steps.filter((step) => step.simulated).map((step) => step.id)).toEqual(['rebuild', 'help-wot', 'help-no-power'])
  })

  test('a sample keeps its own path and never says Copernicus graded it', () => {
    const sample = scenario((s) => {
      s.scenario.title += ' (sample data)'
    })
    const sampleSteps = pitchSteps(sample, sectionViews(sample))
    expect(sampleSteps.map((step) => step.id)).toEqual(['cold-open', 'damage', 'closed', 'rebuild', 'evidence', 'help-wot', 'help-no-power', 'end'])
    const captions = Object.fromEntries(sampleSteps.map((step) => [step.id, step.caption]))
    expect(captions.damage).not.toContain('Copernicus EMS graded')
    expect(captions.damage).not.toContain('Copernicus EMS mapped')
    expect(captions.damage).toContain('written by hand')
    expect(captions.evidence).not.toContain('traces back to')
    expect(captions.evidence).toContain('EMSR756, GeoEye-1, 2024-09-25')
    expect(captions.evidence).toContain('written by hand')
  })

  test('without a destroyed section there is nothing to close, rebuild or trace', () => {
    const empty = scenario((s) => {
      s.sections = []
    })
    const ids = pitchSteps(empty, sectionViews(empty)).map((step) => step.id)
    expect(ids).toEqual(['cold-open', 'damage', 'help-wot', 'help-no-power', 'end'])
  })
})

const effect = (shorter: number, minutes: number, restored: number): IfRebuilt => ({
  residents_shorter_drive: shorter,
  minutes_saved_mean: minutes,
  residents_access_restored: restored,
})

/**
 * Shaped like the real file: 38 destroyed sections, of which only s-037 changes anything
 * alone; two repairs (s-010, s-013) give 410 residents their road back, three give as much
 * as all 38.
 */
function withThreePlans(): Scenario {
  return scenario((s) => {
    const [first] = s.sections
    s.summary.residents_no_road_access = 410
    s.sections = Array.from({ length: 38 }, (_, i) => {
      const id = `s-${String(i + 1).padStart(3, '0')}`
      const length = id === 's-010' ? 176 : id === 's-013' ? 221 : id === 's-037' ? 52 : 120
      return {
        ...first,
        id,
        rank: i + 1,
        length_m: length,
        if_rebuilt: id === 's-037' ? effect(140, 3, 0) : effect(0, 0, 0),
      }
    })
    s.repair_plans = {
      all_sections: { repairs: 38, length_m: 4818, effect: effect(140, 3, 410) },
      plans: [
        { repairs: 1, section_ids: ['s-037'], length_m: 52, place_ids: [], effect: effect(140, 3, 0) },
        { repairs: 2, section_ids: ['s-010', 's-013'], length_m: 397, place_ids: [], effect: effect(0, 0, 410) },
        {
          repairs: 3,
          section_ids: ['s-010', 's-013', 's-037'],
          length_m: 449,
          place_ids: [],
          effect: effect(140, 3, 410),
        },
      ],
    }
  })
}

describe('a file with plans', () => {
  const file = withThreePlans()
  const steps = pitchSteps(file, sectionViews(file))
  const byId = Object.fromEntries(steps.map((step) => [step.id, step]))

  test('a file with plans tells the story in six steps, two help steps and an end card', () => {
    expect(steps.map((step) => step.id)).toEqual([
      'cold-open',
      'damage',
      'plan-1',
      'plan-2',
      'plan-3',
      'evidence',
      'help-wot',
      'help-no-power',
      'end',
    ])
  })

  test('captions are built from the file', () => {
    expect(steps.map((step) => step.caption).slice(0, 6)).toEqual([
      '410 estimated residents have no modelled road to the district hospital in Klodzko.',
      'Copernicus EMS graded 38 road sections destroyed: GeoEye-1, 25 Sep 2024.',
      'Alone, 37 of 38 repairs change nothing. The best one: 140 drive 3 min less.',
      'Two repairs, 397 m: 410 estimated residents regain a modelled road.',
      'Three repairs, 449 of 4,818 m: the effect of rebuilding all 38.',
      'The damage traces back to Copernicus EMS: EMSR756, GeoEye-1, 25 Sep 2024.',
    ])
    expect(coldOpen(file).rows[0]).toEqual({
      value: '410',
      text: 'estimated residents have no modelled road to the district hospital in Klodzko',
      mark: 'none',
    })
  })

  test('the plan steps drive the plan tab and show the two repairs side by side', () => {
    expect(steps.map((step) => [step.id, step.plan, step.mode])).toEqual([
      ['cold-open', null, null],
      ['damage', null, null],
      ['plan-1', 1, 'rebuilt'],
      ['plan-2', 2, 'compare'],
      ['plan-3', 3, 'rebuilt'],
      ['evidence', null, 'after'],
      ['help-wot', null, null],
      ['help-no-power', null, null],
      ['end', 3, 'rebuilt'],
    ])
    expect(steps.filter((step) => step.simulated).map((step) => step.id)).toEqual([
      'plan-1',
      'plan-2',
      'plan-3',
      'help-wot',
      'help-no-power',
    ])
    expect(byId['cold-open'].target).toEqual({ layerOn: false, pickedSectionId: null, evidenceOpen: false })
    expect(byId.damage.target).toEqual({ layerOn: true, pickedSectionId: null, evidenceOpen: false })
  })

  test('the evidence step shows the longest section of the smallest plan that restores access', () => {
    expect(byId.evidence.target).toEqual({ layerOn: true, pickedSectionId: 's-013', evidenceOpen: true })
  })

  test('no caption says the data came overnight', () => {
    for (const step of steps) expect(step.caption).not.toContain('overnight')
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
      {
        value: '310',
        text: 'estimated residents have no modelled road to the district hospital in Klodzko',
        mark: 'none',
      },
      { value: '2,140', text: 'estimated residents have a longer modelled drive, 14 min on average', mark: 'longer' },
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
      '1,200 estimated residents regain a modelled road, and 3,400 more have a modelled drive 9 min shorter.',
    )
    expect(withGain(40, 0)).toBe('40 estimated residents regain a modelled road.')
    expect(withGain(0, 150)).toBe('150 estimated residents have a modelled drive 9 min shorter on average.')
    expect(withGain(0, 0)).toBe('rebuilding this section alone gives no resident a shorter modelled drive.')
  })
})

describe('the help steps on the real file', () => {
  const real = parseScenario(JSON.parse(realScenarioSource))
  const steps = pitchSteps(real, sectionViews(real))
  const byId = Object.fromEntries(steps.map((step) => [step.id, step]))

  test('the WOT step names the need and what is short, as calculations', () => {
    expect(byId['help-wot'].caption).toBe(
      '410 estimated residents, 7 days: 43,050 L of water needed, 22 without assigned support. Calculated from our assumptions.',
    )
    expect(byId['help-wot'].help).toBe('wot-two-villages')
  })

  test('the no-power step says how many channels fail and how many still reach people', () => {
    expect(byId['help-no-power'].caption).toMatch(
      /^No power, no mobile network: \d+ of \d+ channels fail; \d+ still reach people, more slowly\.$/,
    )
    expect(byId['help-no-power'].help).toBe('no-power')
  })

  test('the help steps show the tab, not a picked section or its evidence', () => {
    for (const id of ['help-wot', 'help-no-power']) {
      expect(byId[id].target).toEqual({ layerOn: true, pickedSectionId: null, evidenceOpen: false })
      expect(byId[id].plan).toBeNull()
    }
    expect(steps.filter((step) => step.help !== null).map((step) => step.id)).toEqual(['help-wot', 'help-no-power'])
  })
})
