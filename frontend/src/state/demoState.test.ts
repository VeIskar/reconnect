import { expect, test } from 'vitest'
import { demoReducer, initialDemoState, type DemoAction, type DemoState } from './demoState.ts'

function after(...actions: DemoAction[]): DemoState {
  return actions.reduce(demoReducer, initialDemoState)
}

test('the demo opens with the layer off', () => {
  expect(initialDemoState.layerOn).toBe(false)
})

test('the layer control switches the layer on, and off again', () => {
  expect(after({ type: 'layerToggled' }).layerOn).toBe(true)
  expect(after({ type: 'layerToggled' }, { type: 'layerToggled' }).layerOn).toBe(false)
})

test('a section cannot be picked while the layer is off', () => {
  expect(after({ type: 'sectionPicked', sectionId: 's-01' }).pickedSectionId).toBeNull()
})

test('picking a section marks it, and picking it again lets go of it', () => {
  const pick: DemoAction = { type: 'sectionPicked', sectionId: 's-01' }

  expect(after({ type: 'layerToggled' }, pick).pickedSectionId).toBe('s-01')
  expect(after({ type: 'layerToggled' }, pick, pick).pickedSectionId).toBeNull()
})

test('picking another section moves the pick to it', () => {
  const state = after(
    { type: 'layerToggled' },
    { type: 'sectionPicked', sectionId: 's-01' },
    { type: 'sectionPicked', sectionId: 's-03' },
  )

  expect(state.pickedSectionId).toBe('s-03')
})

test('switching the layer off lets go of the picked section', () => {
  const state = after(
    { type: 'layerToggled' },
    { type: 'sectionPicked', sectionId: 's-01' },
    { type: 'layerToggled' },
  )

  expect(state).toEqual(initialDemoState)
})

test('evidence can be opened only for a picked section', () => {
  expect(after({ type: 'layerToggled' }, { type: 'evidenceOpened' }).evidenceOpen).toBe(false)
  expect(
    after(
      { type: 'layerToggled' },
      { type: 'sectionPicked', sectionId: 's-01' },
      { type: 'evidenceOpened' },
    ).evidenceOpen,
  ).toBe(true)
})

test('closing the evidence keeps the section picked', () => {
  const state = after(
    { type: 'layerToggled' },
    { type: 'sectionPicked', sectionId: 's-01' },
    { type: 'evidenceOpened' },
    { type: 'evidenceClosed' },
  )

  expect(state).toEqual({ layerOn: true, pickedSectionId: 's-01', evidenceOpen: false })
})

test('the evidence of one section does not stay open for another', () => {
  const state = after(
    { type: 'layerToggled' },
    { type: 'sectionPicked', sectionId: 's-01' },
    { type: 'evidenceOpened' },
    { type: 'sectionPicked', sectionId: 's-03' },
  )

  expect(state).toEqual({ layerOn: true, pickedSectionId: 's-03', evidenceOpen: false })
})
