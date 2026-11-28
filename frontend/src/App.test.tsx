import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import App from './App.tsx'

test('before the scenario arrives the app is one main landmark that says it is loading', () => {
  const html = renderToStaticMarkup(<App />)

  expect(html.match(/<main[\s>]/g)).toHaveLength(1)
  expect(html).toMatch(/<main[^>]*>.*<p role="status"[^>]*>Loading the scenario<\/p>.*<\/main>/s)
})

// The locked screenshot and axe specs act as soon as an h1 is visible. The loading state
// must not offer one, or they would capture it instead of the screen.
test('the loading state has no h1, so only the loaded screen can be taken for the screen', () => {
  const html = renderToStaticMarkup(<App />)

  expect(html).not.toMatch(/<h1[\s>]/)
})
