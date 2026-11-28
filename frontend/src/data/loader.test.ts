import { expect, test } from 'vitest'
import { specBasemap, specScenario } from '../testing/specExample.ts'
import { loadDemoData, type FetchJson } from './loader.ts'

type Answer = { status: number; body: unknown }

function apiAnswering(answers: Record<string, Answer>): { fetchJson: FetchJson; asked: string[] } {
  const asked: string[] = []
  const fetchJson: FetchJson = async (path) => {
    asked.push(path)
    const answer = answers[path] ?? { status: 404, body: { detail: 'Not Found' } }
    return {
      ok: answer.status >= 200 && answer.status < 300,
      status: answer.status,
      json: async () => answer.body,
    }
  }
  return { fetchJson, asked }
}

const bothDocuments = {
  '/api/scenario': { status: 200, body: specScenario() },
  '/api/basemap': { status: 200, body: specBasemap() },
}

test('the loader reads the SPEC example from the two endpoints', async () => {
  const { fetchJson, asked } = apiAnswering(bothDocuments)

  const data = await loadDemoData(fetchJson)

  expect(asked.toSorted()).toEqual(['/api/basemap', '/api/scenario'])
  expect(data.scenario).toEqual(specScenario())
  expect(data.basemap).toEqual(specBasemap())
})

test('a place with no route keeps minutes_after null', async () => {
  const { fetchJson } = apiAnswering(bothDocuments)

  const data = await loadDemoData(fetchJson)

  const kletno = data.scenario.places.find((place) => place.id === 'p-021')
  expect(kletno).toMatchObject({ access: 'none', minutes_after: null, residents: 60 })
})

test('an endpoint that does not answer 200 is named in the error', async () => {
  const { fetchJson } = apiAnswering({
    ...bothDocuments,
    '/api/scenario': { status: 500, body: { detail: 'Internal Server Error' } },
  })

  await expect(loadDemoData(fetchJson)).rejects.toThrow('GET /api/scenario answered 500')
})

test('a missing basemap is named in the error', async () => {
  const { fetchJson } = apiAnswering({ '/api/scenario': bothDocuments['/api/scenario'] })

  await expect(loadDemoData(fetchJson)).rejects.toThrow('GET /api/basemap answered 404')
})
