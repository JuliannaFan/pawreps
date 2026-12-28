import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { readFile } from 'node:fs/promises'
test('judge path, simulated match, share card and persistent receipt', async ({ page }) => {
  const network: string[] = []
  page.on('request', (r) => network.push(r.url()))
  await page.goto('./')
  await page.getByRole('link', { name: 'Buddies', exact: true }).click()
  await page.getByRole('button', { name: 'Move for Milo' }).click()
  await page.getByRole('button', { name: 'Judge Demo Trace' }).click()
  await expect(page.getByRole('heading', { name: 'RM1 unlocked for Milo!' })).toBeVisible({
    timeout: 18000,
  })
  expect(network.filter((url) => /\.task|\.wasm/.test(url))).toHaveLength(0)
  await page.getByRole('button', { name: 'RM3', exact: true }).click()
  await page.getByRole('button', { name: 'Match RM3', exact: true }).click()
  await page.getByRole('button', { name: 'Confirm simulated RM3' }).click()
  await expect(page.getByText(/RM3 match recorded/)).toBeVisible()
  const dl = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download PNG' }).click()
  const file = await dl,
    png = await readFile(await file.path())
  expect(png.readUint32BE(16)).toBe(1080)
  expect(png.readUint32BE(20)).toBe(1350)
  await page.getByRole('link', { name: /View ledger/ }).click()
  await page.reload()
  await expect(page.getByText('RM99.00')).toBeVisible()
  await expect(page.getByText(/\+RM3 match/)).toBeVisible()
})
test('synthetic replay without response earns nothing', async ({ page }) => {
  await page.goto('./#challenge?demo=replay&ex=raise')
  await expect(page.getByText('No funds released')).toBeVisible({ timeout: 18000 })
  await expect(page.getByText(/hand check was missed/)).toBeVisible()
  await page.getByRole('link', { name: /View ledger/ }).click()
  await expect(page.getByText('RM100.00')).toBeVisible()
})
test('camera denial leaves working fallback', async ({ page, context }) => {
  await context.clearPermissions()
  await page.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
      value: () => Promise.reject(new DOMException('denied', 'NotAllowedError')),
    })
  })
  await page.goto('./#challenge')
  await page.getByRole('button', { name: 'Start camera' }).click()
  await expect(page.getByRole('alert')).toContainText(/denied/)
  await expect(page.getByRole('button', { name: 'Judge Demo Trace' })).toBeEnabled()
})
test('small screens, semantic controls, critical accessibility', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 810 })
  const issues: string[] = []
  for (const route of [
    'home',
    'challenge',
    'pets',
    'ledger',
    'teams',
    'pilot',
    'premium',
    'shelter',
    'simulator',
    'evidence',
    'models',
    'walk',
    'about',
  ]) {
    await page.goto('./#' + route)
    await page.locator('main h1').first().waitFor()
    await page.waitForTimeout(120)
    expect(await page.evaluate(() => document.body.scrollWidth), route).toBeLessThanOrEqual(375)
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    for (const v of violations)
      issues.push(route + ' ' + v.id + ' ' + v.nodes.map((x) => x.target + ' ' + x.failureSummary).join(' '))
  }
  expect(issues).toEqual([])
})
test('fresh inputs evaluate locally and a sample widget opens the right challenge', async ({ page }) => {
  await page.goto('./#shelter')
  await expect(page.getByText('ONNX · checked')).toBeVisible({ timeout: 25000 })
  await page.goto('./widget.html?pet=nori')
  await expect(page.locator('pawreps-widget a:visible')).toHaveAttribute('href', /pet=nori/)
})
test('detailed shelter form checks ONNX and clears breed on species switch', async ({ page }) => {
  await page.goto('./#shelter?pet=milo')
  await page.getByText('Improve the estimate', { exact: false }).click()
  await page.getByLabel('Malaysian state').selectOption('41326')
  await page.getByLabel('Adoption fee').fill('0')
  await page.getByLabel('Sex', { exact: false }).selectOption('1')
  await page.getByLabel('Primary breed').selectOption('109')
  await expect(page.getByText('Detailed model · 10 fields')).toBeVisible()
  await expect(page.getByText('ONNX · checked')).toBeVisible({ timeout: 25000 })
  await page.getByLabel('Species', { exact: false }).selectOption('cat')
  await expect(page.getByLabel('Primary breed')).toHaveValue('')
  await expect(page.getByText('Quick model · 6 fields')).toBeVisible()
})
test('static Teams offers live rooms without contacting Render', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (r) => {
    if (r.url().includes('onrender.com') || r.url().includes('/room-api/')) requests.push(r.url())
  })
  await page.goto('./#teams')
  const link = page.getByRole('link', { name: /Open live rooms/ })
  await expect(link).toBeVisible()
  await expect(link).toHaveAttribute('href', 'https://pawreps-rooms.onrender.com/#teams')
  await expect(link).toHaveAttribute('rel', /noreferrer/)
  expect(requests).toEqual([])
})
test('judge device check, shared cost stress test and relay', async ({ page }) => {
  await page.goto('./#evidence')
  await page.getByRole('button', { name: 'Run on this device' }).click()
  await expect(page.getByText(/Both models matched/)).toBeVisible({ timeout: 25000 })
  await page.goto('./#simulator')
  await page.getByText('Stress test a shared campaign').click()
  await page.getByRole('button', { name: /Try 0.5%/ }).click()
  await expect(page.getByText(/Break-even sponsor/)).toContainText('RM23.15')
  await page.goto('./#teams?relay=01234567890123456789012345678901&marks=jsr')
  await expect(page.getByText(/Pass a challenge to a friend/)).toContainText('3 of 10')
  await expect(page.getByText('Only the exercise sequence', { exact: false })).toBeVisible()
})
