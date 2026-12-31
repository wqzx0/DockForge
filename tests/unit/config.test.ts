import { describe, it, expect } from 'vitest'
import { presets, random } from '../../src/presets'
import { safeUrl, parse, config, uid } from '../../src/types/config'
import { generate, formats } from '../../src/generators/source'
import { parse as parseVue, compileScript } from '@vue/compiler-sfc'
import ts from 'typescript'

describe('dock configuration', () => {
  it('round-trips every preset and validates random designs', () => {
    expect(presets.length).toBeGreaterThanOrEqual(15)
    for (const dock of [...presets, ...Array.from({ length: 10 }, random)])
      expect(parse(JSON.stringify(dock))).toEqual(dock)
  })
  it('rejects unsafe URLs and accepts local and external destinations', () => {
    for (const bad of [
      'javascript:alert(1)',
      'data:text/html,test',
      'file:///c:/',
      'vbscript:bad',
      '//external',
      'https://user:pass@host',
      '\\evil.com',
      '\nhttps://local',
    ])
      expect(safeUrl(bad)).toBe(false)
    for (const good of [
      'https://example.org',
      '/projects',
      './menu',
      '#home',
      'mailto:me@example.com',
      'tel:+123456',
    ])
      expect(safeUrl(good)).toBe(true)
  })
  it('rejects invalid images, duplicate identifiers and out-of-range values', () => {
    const dock = structuredClone(presets[0])
    dock.items[0].image = 'data:image/svg+xml;base64,abc'
    expect(config.safeParse(dock).success).toBe(false)
    dock.items[0].image = ''
    dock.items[0].id = dock.items[1].id
    expect(config.safeParse(dock).success).toBe(false)
    dock.items[0].id = uid()
    dock.surface.padding = -10
    expect(config.safeParse(dock).success).toBe(false)
  })
  it('serializes arbitrary text without injecting markup', () => {
    const dock = structuredClone(presets[0])
    dock.items[0].name = '</script><img src=x onerror=alert(1)>'
    const files = generate(dock, 'HTML + CSS + JS')
    expect(files['runtime.js']).not.toContain('</script>')
    expect(parse(generate(dock, 'JSON')['dock.json'])).toEqual(dock)
  })
})
describe('standalone source', () => {
  for (const format of formats.filter((x) => x !== 'JSON'))
    it('compiles ' + format, () => {
      const files = generate(presets[0], format)
      expect(files['runtime.js']).toContain('export function attachDock')
      expect(files['dock.css']).toContain('.df-dock')
      if (files['Dock.vue']) {
        const { descriptor, errors } = parseVue(files['Dock.vue'])
        expect(errors).toEqual([])
        files['Dock.js'] = compileScript(descriptor, { id: 'dock', inlineTemplate: true }).content
      }
      for (const [name, source] of Object.entries(files)) {
        if (!/\.[jt]sx?$/.test(name)) continue
        if (name.endsWith('.d.ts')) continue
        const result = ts.transpileModule(source, {
          fileName: name,
          reportDiagnostics: true,
          compilerOptions: {
            module: ts.ModuleKind.ESNext,
            target: ts.ScriptTarget.ES2022,
            jsx: ts.JsxEmit.ReactJSX,
          },
        })
        expect(result.diagnostics).toEqual([])
        for (const ref of source.matchAll(/(?:from |import )['"]\.\/([^'"]+)['"]/g))
          expect(files[ref[1]]).toBeDefined()
      }
    })
})
