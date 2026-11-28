/** Where the duty officer is in the demo flow of SPEC.md: layer, picked section, evidence. */
export type DemoState = {
  layerOn: boolean
  pickedSectionId: string | null
  evidenceOpen: boolean
}

export type DemoAction =
  | { type: 'layerToggled' }
  | { type: 'sectionPicked'; sectionId: string }
  | { type: 'evidenceOpened' }
  | { type: 'evidenceClosed' }

export const initialDemoState: DemoState = {
  layerOn: false,
  pickedSectionId: null,
  evidenceOpen: false,
}

export function demoReducer(state: DemoState, action: DemoAction): DemoState {
  switch (action.type) {
    case 'layerToggled':
      // Sections exist on screen only with the layer, so switching it off also lets go of
      // the picked one and of its evidence.
      return state.layerOn ? initialDemoState : { ...state, layerOn: true }
    case 'sectionPicked':
      if (!state.layerOn) return state
      return {
        ...state,
        pickedSectionId: state.pickedSectionId === action.sectionId ? null : action.sectionId,
        evidenceOpen: false,
      }
    case 'evidenceOpened':
      return state.pickedSectionId === null ? state : { ...state, evidenceOpen: true }
    case 'evidenceClosed':
      return { ...state, evidenceOpen: false }
  }
}
