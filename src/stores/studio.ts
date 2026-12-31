import { create } from 'zustand'
import { type Dock, uid, config } from '../types/config'
import { presets } from '../presets'
type Project = { id: string; dock: Dock; original: Dock }
const project = (dock: Dock): Project => ({ id: uid(), dock, original: dock })
export const panels = [
  'Presets',
  'Items',
  'Appearance',
  'Animations',
  'Tooltips',
  'Indicators',
  'Layout',
  'Settings',
] as const
type Panel = (typeof panels)[number]
export const scenes = [
  'Minimal desktop',
  'Dark portfolio',
  'Light portfolio',
  'Dashboard',
  'Gradient wallpaper',
  'Monochrome wallpaper',
  'Transparent checkerboard',
  'Custom wallpaper',
] as const
export const devices = ['Desktop', 'Laptop', 'Tablet', 'Mobile', 'Custom'] as const
type Options = {
  scene: string
  device: string
  width: number
  height: number
  wallpaper: string
  frame: boolean
  guides: boolean
  light: boolean
  zoom: number
}
type State = {
  doc: Project
  projects: Project[]
  selected: string
  panel: Panel
  past: Dock[]
  future: Dock[]
  compare: boolean
  options: Options
  favorite: string[]
  recent: string[]
  icons: string[]
  custom: Project[]
  message: string
  saving: string
  drawer: string
  dialog: string
  code: boolean
}
function initial(): State {
  return {
    doc: project(presets[0]),
    projects: [],
    selected: presets[0].items[0].id,
    panel: 'Items',
    past: [],
    future: [],
    compare: false,
    options: {
      scene: scenes[0],
      device: devices[0],
      width: 940,
      height: 600,
      wallpaper: '',
      frame: false,
      guides: false,
      light: false,
      zoom: 1,
    },
    favorite: [],
    recent: [],
    icons: [],
    custom: [],
    message: '',
    saving: 'Local',
    drawer: '',
    dialog: '',
    code: false,
  }
}
export const useStudio = create<State>(() => initial())
export const read = useStudio.getState
export const set = useStudio.setState
export const notify = (message: string) => set({ message })
export const fail = (e: unknown) => notify(e instanceof Error ? e.message : 'Operation failed.')
export const option = (patch: Partial<Options>) => set({ options: { ...read().options, ...patch } })
export function change(patch: Partial<Dock>, merge = false) {
  const { doc, past, selected } = read()
  if (
    Object.entries(patch).every(
      ([key, v]) =>
        v === doc.dock[key as keyof Dock] ||
        (key === 'items' &&
          Array.isArray(v) &&
          v.length === doc.dock.items.length &&
          v.every((item, i) => item === doc.dock.items[i])),
    )
  )
    return
  const dock = { ...doc.dock, ...patch }
  if (!config.safeParse(dock).success) return notify('Check the values, item names and URLs.')
  set({
    doc: { ...doc, dock },
    past: merge ? past : [...past.slice(-59), doc.dock],
    future: [],
    compare: false,
    selected: dock.items.some((i) => i.id === selected) ? selected : (dock.items[0]?.id ?? ''),
  })
}
export function undo(redo = false) {
  const { doc, past, future } = read()
  const dock = (redo ? future : past).at(-1)
  if (dock)
    set({
      doc: { ...doc, dock },
      past: redo ? [...past, doc.dock] : past.slice(0, -1),
      future: redo ? future.slice(0, -1) : [...future, doc.dock],
      selected: dock.items[0]?.id ?? '',
      compare: false,
    })
}
export function open(next: Project) {
  const { doc, projects } = read()
  set({
    doc: next,
    projects: [doc, ...projects.filter((p) => p.id !== doc.id && p.id !== next.id)],
    past: [],
    future: [],
    selected: next.dock.items[0]?.id ?? '',
    compare: false,
    drawer: '',
    panel: 'Items',
  })
}
export function createProject(dock: Dock) {
  open(project(dock))
}
export function select(id: string) {
  set({ selected: id, panel: 'Items', drawer: 'right' })
}
export function toggle(list: string[], id: string) {
  return list.includes(id) ? list.filter((x) => x !== id) : [id, ...list]
}
let db: IDBDatabase | undefined
let timer = 0
export async function storage() {
  db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('dockforge', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('data')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  const data = await new Promise<Partial<State>>((resolve, reject) => {
    const r = db!.transaction('data').objectStore('data').get('editor')
    r.onsuccess = () => resolve(r.result ?? {})
    r.onerror = () => reject(r.error)
  })
  set(data)
  const save = () => {
    clearTimeout(timer)
    const { doc, projects, options, custom, favorite, icons, recent, selected } = read()
    const tx = db!.transaction('data', 'readwrite')
    tx.objectStore('data').put(
      { doc, projects, options, custom, favorite, icons, recent, selected },
      'editor',
    )
    tx.oncomplete = () => set({ saving: 'Saved' })
    tx.onabort = () =>
      set({ saving: 'Save failed', message: 'Storage is full. Export your configuration to keep it.' })
  }
  useStudio.subscribe((state, prev) => {
    if (
      ['doc', 'projects', 'options', 'custom', 'favorite', 'icons', 'recent', 'selected'].some(
        (k) => state[k as keyof State] !== prev[k as keyof State],
      )
    ) {
      clearTimeout(timer)
      timer = window.setTimeout(save, 180)
      set({ saving: 'Saving…' })
    }
  })
  window.addEventListener('pagehide', save)
  save()
}
export function clearData() {
  if (!confirm('Remove all local projects, presets and preferences?')) return
  clearTimeout(timer)
  set(initial())
  notify('Local projects and preferences cleared.')
}
