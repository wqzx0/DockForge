import { test, expect } from '@playwright/test'
import JSZip from 'jszip'
import { readFile } from 'node:fs/promises'
test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.waitForSelector('.df-dock')
})
test('keyboard, tooltip, magnification and reduced motion', async ({ page }) => {
  const items = page.locator('.df-item')
  await items.first().hover()
  await expect(page.locator('.df-tip')).toHaveText('Home')
  await expect
    .poll(() =>
      items
        .first()
        .locator('.df-tile')
        .evaluate((el) => el.getBoundingClientRect().width),
    )
    .toBeGreaterThan(55)
  await items.first().focus()
  await page.keyboard.press('ArrowRight')
  await expect(items.nth(1)).toBeFocused()
  await expect(page.locator('.df-tip')).toHaveText('Search')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(items.first().locator('.df-tile')).toHaveCSS('transform', 'none')
})
test('drag and drop, undo, redo and local persistence', async ({ page }) => {
  const list = page.locator('.item-name')
  const from = await page.getByLabel('Reorder Home').boundingBox()
  const to = await page.getByLabel('Reorder Mail').boundingBox()
  if (!from || !to) throw Error('Missing drag handles')
  await page.mouse.move(from.x + 8, from.y + 12)
  await page.mouse.down()
  await page.mouse.move(to.x + 8, to.y + 18, { steps: 20 })
  await page.mouse.up()
  await expect(list.first()).toHaveText('Search')
  await expect(page.locator('.save')).toHaveText('Saved')
  await page.getByTitle('Undo').click()
  await expect(list.first()).toHaveText('Home')
  await page.getByTitle('Redo').click()
  await expect(list.first()).toHaveText('Search')
  await page.getByLabel('Project name').fill('My dock')
  await expect(page.locator('.save')).toHaveText('Saved')
  await page.reload()
  await expect(page.getByLabel('Project name')).toHaveValue('My dock')
  await expect(list.first()).toHaveText('Search')
})
test('sanitize SVG and round-trip JSON', async ({ page }) => {
  await page.getByText('Choose icon').click()
  await page
    .locator('dialog input[type=file]')
    .setInputFiles({
      name: 'icon.svg',
      mimeType: 'image/svg+xml',
      buffer: Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" onload="alert(1)"><script>alert(1)</script><circle r="10" cx="12" cy="12" fill="red"/></svg>',
      ),
    })
  await expect(page.locator('.df-item img')).toHaveAttribute('src', /^data:image\/webp/)
  await page
    .getByRole('navigation', { name: 'Editor tools' })
    .getByRole('button', { name: 'Settings', exact: true })
    .click()
  const pending = page.waitForEvent('download')
  await page.getByText('Export JSON').click()
  const data = await readFile(await (await pending).path())
  await page.getByText('New project').click()
  await page
    .getByRole('navigation', { name: 'Editor tools' })
    .getByRole('button', { name: 'Settings', exact: true })
    .click()
  await page.getByText('Import JSON').click()
  await page
    .locator('dialog input[type=file]')
    .setInputFiles({ name: 'dock.json', mimeType: 'application/json', buffer: data })
  await expect(page.locator('.df-item img')).toHaveAttribute(
    'src',
    JSON.parse(data.toString()).items[0].image,
  )
})
test('responsive previews, properties and CodeMirror', async ({ page }) => {
  await page.getByLabel('Device', { exact: true }).selectOption('Mobile')
  await expect(page.locator('.df-dock')).toBeVisible()
  await page.getByRole('button', { name: 'Layout', exact: true }).click()
  await page.getByLabel('Orientation', { exact: true }).selectOption('Vertical')
  await expect(page.locator('.df-strip')).toHaveCSS('flex-direction', 'column')
  await page.getByRole('button', { name: 'Appearance', exact: true }).click()
  await page.getByLabel('Background type').selectOption('Linear')
  await expect(page.locator('.df-bar')).toHaveCSS('background-image', /linear-gradient/)
  await page.getByText('Source code').click()
  await page.getByLabel('Framework').selectOption('React TS')
  await expect(page.locator('.cm-content')).toContainText('export default function Dock')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByTitle('Open properties').click()
  await expect(page.locator('.right')).toBeVisible()
  await page.getByTitle('Close properties').click()
  await expect(page.locator('.right')).toBeHidden()
})
test('standalone HTML ZIP runs without the editor', async ({ page }) => {
  await page.getByTitle('Export Code').click()
  const pending = page.waitForEvent('download')
  await page.getByText('Download ZIP').click()
  const zip = await JSZip.loadAsync(await readFile(await (await pending).path()))
  const files: Record<string, string> = {}
  for (const name of ['index.html', 'runtime.js', 'main.js', 'dock.css'])
    files[name] = await zip.file(name)!.async('string')
  await page.route('http://127.0.0.1:4173/export/**', (route) => {
    const name = route.request().url().split('/').at(-1)!
    return route.fulfill({
      body: files[name],
      contentType: name.endsWith('html')
        ? 'text/html'
        : name.endsWith('css')
          ? 'text/css'
          : 'text/javascript',
    })
  })
  await page.goto('/export/index.html')
  await expect(page.locator('.df-item')).toHaveCount(8)
  await expect(page.locator('.df-item').first()).toHaveAttribute('href', '#home')
  await page.locator('.df-item').nth(1).click()
  await expect(page).toHaveURL(/#search$/)
  await expect(page.locator('.df-active')).toHaveAttribute('aria-label', 'Search')
})
