import { expect, test, type Locator, type Page } from '@playwright/test'

// What the screen must carry for this test, besides the visible English labels below:
// data-testid summary-residents-longer-drive, summary-extra-minutes,
// summary-residents-no-road-access, rebuilt-residents-shorter-drive, rebuilt-minutes-saved,
// rebuilt-residents-access-restored, evidence-card; a list named "Destroyed road sections"
// whose every item holds one button.

type Source = {
  id: string
  provider: string
  activation: string
  area: string
  sensor: string
  acquired: string
}

type Section = {
  name: string
  rank: number
  grade: string
  source_id: string
  if_rebuilt: {
    residents_shorter_drive: number
    minutes_saved_mean: number
    residents_access_restored: number
  }
}

type Scenario = {
  sources: Source[]
  summary: {
    residents_longer_drive: number
    extra_minutes_mean: number
    residents_no_road_access: number
  }
  sections: Section[]
}

const UPDATE_BUDGET_MS = 1000

// Matches the whole number however the screen groups its digits: 2140, 2,140 or 2 140.
function wholeNumber(value: number): RegExp {
  const digits = String(value).split('').join('[\\s,.\\u00a0\\u202f]?')
  return new RegExp(`(?<!\\d)${digits}(?!\\d)`)
}

function literal(text: string): RegExp {
  return new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
}

async function expectNumber(locator: Locator, value: number): Promise<void> {
  await expect(locator).toHaveText(wholeNumber(value), { timeout: UPDATE_BUDGET_MS })
}

function damageLayerControl(page: Page): Locator {
  const name = 'Copernicus damage layer'
  return page
    .getByRole('checkbox', { name })
    .or(page.getByRole('switch', { name }))
    .or(page.getByRole('button', { name }))
}

test('the duty officer ranks destroyed road sections and opens the evidence', async ({
  page,
  request,
}) => {
  const requestsOutsideLocalhost: string[] = []
  page.on('request', (sent) => {
    const url = new URL(sent.url())
    const isWeb = url.protocol === 'http:' || url.protocol === 'https:'
    if (isWeb && url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') {
      requestsOutsideLocalhost.push(sent.url())
    }
  })

  const response = await request.get('/api/scenario')
  expect(response.status(), 'GET /api/scenario').toBe(200)
  const scenario = (await response.json()) as Scenario
  const ranked = [...scenario.sections].sort((a, b) => a.rank - b.rank)
  expect(ranked.length, 'sections in the scenario file').toBeGreaterThan(0)
  const top = ranked[0]

  const sectionList = page.getByRole('list', { name: 'Destroyed road sections' })
  const sectionItems = sectionList.getByRole('listitem')

  await test.step('M1: without the Copernicus layer no section is listed', async () => {
    await page.goto('/')
    await expect(damageLayerControl(page)).toBeVisible()
    await expect(sectionItems).toHaveCount(0)
  })

  await test.step('M1: the layer shows what the flood changed', async () => {
    await damageLayerControl(page).click()

    await expectNumber(
      page.getByTestId('summary-residents-longer-drive'),
      scenario.summary.residents_longer_drive,
    )
    await expectNumber(
      page.getByTestId('summary-extra-minutes'),
      scenario.summary.extra_minutes_mean,
    )
    await expectNumber(
      page.getByTestId('summary-residents-no-road-access'),
      scenario.summary.residents_no_road_access,
    )
  })

  await test.step('M2: every destroyed section is listed in rank order', async () => {
    await expect(sectionItems).toHaveText(ranked.map((section) => literal(section.name)))

    const restoring = ranked.findIndex((section) => section.if_rebuilt.residents_access_restored > 0)
    if (restoring >= 0) {
      const item = sectionItems.nth(restoring)
      await expect(item).toContainText(/road access/i)
      await expect(item).toContainText(
        wholeNumber(ranked[restoring].if_rebuilt.residents_access_restored),
      )
    }
  })

  await test.step('M3: picking the first section shows what rebuilding it gives', async () => {
    const pick = sectionItems.first().getByRole('button')
    await pick.click()

    await expect(pick).toHaveAttribute('aria-pressed', 'true', { timeout: UPDATE_BUDGET_MS })
    await expectNumber(
      page.getByTestId('rebuilt-residents-shorter-drive'),
      top.if_rebuilt.residents_shorter_drive,
    )
    await expectNumber(page.getByTestId('rebuilt-minutes-saved'), top.if_rebuilt.minutes_saved_mean)
    await expectNumber(
      page.getByTestId('rebuilt-residents-access-restored'),
      top.if_rebuilt.residents_access_restored,
    )
  })

  await test.step('M4: the evidence card names source, sensor and date', async () => {
    const source = scenario.sources.find((candidate) => candidate.id === top.source_id)
    expect(source, `source ${top.source_id} of the first section`).toBeDefined()

    await page.getByRole('button', { name: 'Show evidence' }).click()

    const card = page.getByTestId('evidence-card')
    await expect(card).toBeVisible()
    for (const text of [
      source!.provider,
      source!.activation,
      source!.area,
      source!.sensor,
      source!.acquired.slice(0, 10),
      top.grade,
    ]) {
      await expect(card).toContainText(text)
    }
  })

  await test.step('M4: an unassessed road is "no observation", never "passable"', async () => {
    await expect(page.getByText('no observation').first()).toBeVisible()
    await expect(page.getByText(/\bpassable\b/i)).toHaveCount(0)
  })

  expect(requestsOutsideLocalhost, 'requests outside localhost').toEqual([])
})
