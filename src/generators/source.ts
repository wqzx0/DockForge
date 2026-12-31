import JSZip from 'jszip'
import { glyphs } from '../assets/icons'
import runtime from '../animations/runtime.js?raw'
import style from '../animations/dock.css?raw'
import license from 'lucide-react/LICENSE?raw'
import { config, type Dock } from '../types/config'

export const formats = [
  'HTML + CSS + JS',
  'React JS',
  'React TS',
  'React + Tailwind',
  'Next.js',
  'Vue 3',
  'JSON',
] as const
export type Format = (typeof formats)[number]
export function generate(dock: Dock, format: Format) {
  const clean = config.parse(dock)
  const json = JSON.stringify(clean, null, 2)
  if (format === 'JSON') return { 'dock.json': json } as Record<string, string>
  const names = new Set(['Home', ...clean.items.map((i) => i.icon)])
  const icons = Object.fromEntries(Object.entries(glyphs).filter(([name]) => names.has(name)))
  const css = style.trim() + '\n'
  const code =
    runtime.trim() +
    '\n\nconst config = ' +
    json.replaceAll('<', '\\u003c') +
    '\nconst icons = ' +
    JSON.stringify(icons, null, 2) +
    '\n\nexport function attachDock(host) {\n  return mountDock(host, config, icons)\n}\n'
  const files: Record<string, string> = {
    'runtime.js': code,
    'dock.css': css,
    'LICENSE-icons.txt':
      license +
      '\n\nBrand icons from Simple Icons (CC0) and LinkedIn. Trademarks belong to their respective owners.\n',
  }
  let setup = ''
  if (format === 'HTML + CSS + JS') {
    files['index.html'] = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Navigation</title>
  <link rel="stylesheet" href="./dock.css">
</head>
<body>
  <div id="dock"></div>
  <script type="module" src="./main.js"></script>
</body>
</html>`
    files['main.js'] =
      "import { attachDock } from './runtime.js'\n\nattachDock(document.getElementById('dock'))\n"
    setup = 'Serve the directory with a static HTTP server and open index.html. No dependencies are required.'
  } else if (format === 'Vue 3') {
    files['Dock.vue'] = `<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { attachDock } from './runtime.js'
import './dock.css'

const host = ref(null)
let handle
onMounted(() => { handle = attachDock(host.value) })
onBeforeUnmount(() => handle?.destroy())
</script>

<template><div ref="host" class="dock-host"></div></template>`
    setup =
      "Install Vue 3 with npm install vue. In your parent component, import Dock from './Dock.vue' and use <Dock /> in its template."
  } else {
    const typed = format === 'React TS' || format === 'Next.js'
    const next = format === 'Next.js'
    const tailwind = format === 'React + Tailwind'
    files[typed ? 'Dock.tsx' : 'Dock.jsx'] =
      `${next ? "'use client'\n" : ''}import { useEffect, useRef } from 'react'
import { attachDock } from './runtime.js'
import './dock.css'

export default function Dock() {
  const host = useRef${typed ? '<HTMLDivElement>' : ''}(null)
  useEffect(() => {
    if (!host.current) return
    const handle = attachDock(host.current)
    return () => handle.destroy()
  }, [])
  return <div ref={host} className="${tailwind ? 'relative isolate w-full' : 'dock-host'}" />
}`
    if (typed)
      files['runtime.d.ts'] =
        'export function attachDock(host: HTMLElement): { destroy(): void; replay(): void; wake(): void }\n'
    setup = next
      ? 'Add the files to your Next.js App Router project. Install dependencies with npm install next react react-dom.'
      : 'Install React with npm install react react-dom.'
    if (tailwind)
      setup +=
        ' Enable Tailwind CSS in your app and include this directory in its source scan. The dock uses scoped CSS for custom styles and Tailwind utilities on the host.'
    setup += "\n\nImport the component with import Dock from './Dock' and render <Dock />."
  }
  files['README.md'] =
    '# Navigation dock\n\n' +
    setup +
    '\n\nListen for the bubbling dock:select event on the host to handle action buttons. Event detail includes id, name and kind. Theme toggles switch the dark class on the document root. For absolute positioning, use a positioned parent.\n\nKeep LICENSE-icons.txt with the component.\n'
  return files
}
export function download(data: Blob, name: string) {
  const url = URL.createObjectURL(data)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
export async function saveFiles(dock: Dock, format: Format) {
  const files = generate(dock, format)
  const name = dock.name.replace(/[^\w-]/g, '-') || 'dock'
  if (format === 'JSON')
    return download(new Blob([files['dock.json']], { type: 'application/json' }), name + '.json')
  const zip = new JSZip()
  for (const [key, file] of Object.entries(files)) zip.file(key, file)
  download(await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' }), name + '.zip')
}
