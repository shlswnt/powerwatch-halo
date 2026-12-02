import { expect, test } from '@playwright/test'

test('Instrumentation Sites shows only the planned transformers, and Map brings them all back', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the rail is desktop-only')
  await page.goto('/')
  const rail = page.getByRole('navigation', { name: 'Main' })
  const count = page.getByText(/^\d+ transformers$/)
  await expect(count).toBeVisible()
  const all = parseInt((await count.textContent())!)

  await rail.getByRole('button', { name: 'Instrumentation Sites' }).click()
  await expect(page).toHaveURL(/v=sites/)
  await expect(page.getByRole('heading', { name: 'Instrumentation Sites' })).toBeVisible()
  await expect(rail.getByRole('button', { name: 'Instrumentation Sites' })).toHaveAttribute('data-active')
  const sites = page.getByText(/^\d+ sites/)
  await expect(sites).toContainText('not mapped yet')
  const n = parseInt((await sites.textContent())!)
  expect(n).toBeGreaterThan(100)
  expect(n).toBeLessThan(all)

  await rail.getByRole('button', { name: 'Map' }).click()
  await expect(page).not.toHaveURL(/v=sites/)
  await expect(page.getByRole('heading', { name: 'PowerWatch Halo' })).toBeVisible()
  await expect(count).toHaveText(`${all} transformers`)
})

test('Reports lists the map changes by build, and a change opens that transformer', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the rail is desktop-only')
  await page.goto('/')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Reports' }).click()
  await expect(page).toHaveURL(/v=reports/)
  await expect(page.getByRole('heading', { name: 'Reports' })).toBeVisible()
  const log = page.getByRole('list', { name: 'Map changes' })
  await expect(log.getByText('First snapshot of the map')).toBeVisible()
  // Every build starts closed; the newest is tagged Current. Open it and pick its first added transformer.
  await expect(log.getByRole('region', { name: 'Added' })).toHaveCount(0)
  const current = log.getByRole('button').filter({ hasText: 'Current' })
  await expect(current).toHaveCount(1)
  await current.click()
  const added = log.getByRole('region', { name: 'Added' }).first().getByRole('button').first()
  const name = (await added.locator('span span').first().textContent())!
  await added.click()
  await expect(page.getByTestId('details-title')).toHaveText('Transformer')
  await expect(page.getByRole('complementary', { name: 'Details' })).toContainText(name)
})
