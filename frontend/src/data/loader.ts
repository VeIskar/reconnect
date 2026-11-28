import type { DemoData } from './contract.ts'
import { parseBasemap, parseScenario } from './parse.ts'

/** The part of `fetch` the loader uses, so a test can stand in for the API. */
export type FetchJson = (path: string) => Promise<{
  ok: boolean
  status: number
  json: () => Promise<unknown>
}>

async function getJson(fetchJson: FetchJson, path: string): Promise<unknown> {
  const response = await fetchJson(path)
  if (!response.ok) {
    throw new Error(`GET ${path} answered ${response.status}`)
  }
  return response.json()
}

/** Reads both API documents; everything the screen shows comes from this one call. */
export async function loadDemoData(
  fetchJson: FetchJson = (path) => fetch(path),
): Promise<DemoData> {
  const [scenario, basemap] = await Promise.all([
    getJson(fetchJson, '/api/scenario').then(parseScenario),
    getJson(fetchJson, '/api/basemap').then(parseBasemap),
  ])
  return { scenario, basemap }
}
