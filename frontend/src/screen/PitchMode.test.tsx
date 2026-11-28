import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import type { Scenario } from '../data/contract.ts'
import { parseScenario } from '../data/parse.ts'
import { initialDemoState } from '../state/demoState.ts'
import { specScenario } from '../testing/specExample.ts'
import { sectionViews } from '../view/sections.ts'
import { PitchMode } from './PitchMode.tsx'

function scenario(change: (scenario: Scenario) => void = () => {}): Scenario {
  const parsed = parseScenario(specScenario())
  change(parsed)
  return parsed
}

function render(s: Scenario): string {
  return renderToStaticMarkup(
    <PitchMode
      scenario={s}
      sections={sectionViews(s)}
      demo={initialDemoState}
      dispatch={() => {}}
      mode="rebuilt"
      setMode={() => {}}
      setPlan={() => {}}
      setTab={() => {}}
      setHelp={() => {}}
      onExit={() => {}}
    />,
  )
}

function textOf(markup: string): string {
  return markup
    .replace(/<[^>]+>/g, ' ')
    .replaceAll('&#x27;', "'")
    .replaceAll('&amp;', '&')
    .replace(/\s+/g, ' ')
    .trim()
}

test('opens on the cold open with the numbers of the file', () => {
  const html = render(scenario())
  expect(html).toContain('aria-label="Pitch: Cold open"')
  const frame = textOf(html.match(/<section[^>]*Cold open[^>]*>(.*?)<\/section>/s)?.[1] ?? '')
  expect(frame).toContain('Flood, Klodzko valley, September 2024.')
  expect(frame).toContain('310 estimated residents have no modelled road to the district hospital in Klodzko')
  expect(frame).toContain('2,140 estimated residents have a longer modelled drive, 14 min on average')
  expect(frame).toContain('Which road do you rebuild first?')
})

test('the headline is an h2: the screen keeps its one h1', () => {
  const html = render(scenario())
  expect(html).not.toContain('<h1')
  expect(html).toMatch(/<h2[^>]*>Flood, Klodzko valley, September 2024\.<\/h2>/)
})

test('a real scenario carries no sample mark', () => {
  expect(render(scenario())).not.toContain('Sample data, written by hand')
})

test('a hand-written scenario is marked as one on the cold open', () => {
  const html = render(
    scenario((s) => {
      s.scenario.title += ' (sample data)'
    }),
  )
  expect(html).toMatch(/<p class="pitch-sample">Sample data, written by hand<\/p>/)
  // The title loses its marker in the headline; the mark says it instead.
  expect(html).toContain('Flood, Klodzko valley, September 2024.')
  expect(html).not.toContain('(sample data).')
})

test('the controls work with a mouse and say what they do', () => {
  const html = render(scenario())
  expect(html).toContain('aria-label="Previous step"')
  expect(html).toContain('aria-label="Next step"')
  expect(html).toContain('aria-label="Exit pitch mode"')
  expect(textOf(html)).toContain('1 / 8')
  expect(html).toMatch(/aria-live="polite"[^>]*>310 estimated residents have no modelled road/)
})
