import { test, expect } from '@playwright/test'
import { build } from 'esbuild'
import { compileScript, parse } from '@vue/compiler-sfc'
import { readFile } from 'node:fs/promises'
import JSZip from 'jszip'

for (const format of ['React JS', 'React TS', 'React + Tailwind', 'Next.js', 'Vue 3']) {
  test('mount exported ' + format + ' independently', async ({ page }) => {
    await page.goto('/')
    await page.getByTitle('Export Code').click()
    await page.getByLabel('Target').selectOption(format)
    const pending = page.waitForEvent('download')
    await page.getByText('Download ZIP').click()
    const zip = await JSZip.loadAsync(await readFile(await (await pending).path()))
    const files: Record<string, string> = {}
    for (const file of Object.values(zip.files)) if (!file.dir) files[file.name] = await file.async('string')
    const vue = format === 'Vue 3'
    if (vue) {
      const { descriptor } = parse(files['Dock.vue'])
      files['Dock.js'] = compileScript(descriptor, { id: 'dock', inlineTemplate: true }).content
    }
    const component = Object.keys(files).find((key) => /^Dock\.[jt]sx?$/.test(key))!
    const entry = vue
      ? "import {createApp} from 'vue'; import Dock from './Dock.js'; createApp(Dock).mount('#root')"
      : "import {createRoot} from 'react-dom/client'; import Dock from './" +
        component +
        "'; createRoot(document.querySelector('#root')).render(<Dock/>)"
    const result = await build({
      stdin: { contents: entry, resolveDir: process.cwd(), loader: 'jsx' },
      jsx: 'automatic',
      bundle: true,
      write: false,
      format: 'iife',
      define: { 'process.env.NODE_ENV': '"production"' },
      plugins: [
        {
          name: 'exported-files',
          setup(api) {
            api.onResolve({ filter: /^\.\// }, (args) =>
              files[args.path.slice(2)] ? { path: args.path.slice(2), namespace: 'component' } : undefined,
            )
            api.onLoad({ filter: /.*/, namespace: 'component' }, (args) => ({
              contents: files[args.path],
              loader: args.path.endsWith('.css') ? 'empty' : args.path.endsWith('.tsx') ? 'tsx' : 'jsx',
              resolveDir: process.cwd(),
            }))
          },
        },
      ],
    })
    await page.goto('about:blank')
    await page.setContent('<div id="root"></div>')
    await page.addStyleTag({ content: files['dock.css'] })
    await page.addScriptTag({ content: result.outputFiles[0].text })
    const dock = page.locator('.df-dock')
    await expect(dock.locator('.df-item')).toHaveCount(8)
    await expect(dock.locator('.df-tile').first()).toHaveCSS('background-color', 'rgb(69, 120, 255)')
    await dock.locator('.df-item').first().focus()
    await page.keyboard.press('ArrowRight')
    await expect(dock.locator('.df-item').nth(1)).toBeFocused()
  })
}
