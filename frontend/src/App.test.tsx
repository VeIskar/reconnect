import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import App from './App.tsx'

test('the start screen has one main landmark holding one h1', () => {
  const html = renderToStaticMarkup(<App />)

  expect(html.match(/<main[\s>]/g)).toHaveLength(1)
  expect(html.match(/<h1[\s>]/g)).toHaveLength(1)
  expect(html).toMatch(/<main[^>]*>.*<h1[^>]*>ReConnect<\/h1>.*<\/main>/s)
})
