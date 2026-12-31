import { useEffect, useRef } from 'react'
import {
  Blocks,
  Layers,
  Palette,
  MousePointer2,
  MessageSquare,
  Dot,
  LayoutGrid,
  Settings2,
  Undo2,
  Redo2,
  Download,
  PanelLeft,
  PanelRight,
  X,
  Play,
  Check,
  CloudOff,
} from 'lucide-react'
import { useStudio, panels, undo, read, set, change, createProject, fail } from './stores/studio'
import { Items, ItemEditor, Icons } from './components/Items'
import { Properties } from './components/Properties'
import { Library } from './components/Library'
import { Preview } from './components/Preview'
import { Code, Export } from './components/Code'
import { parse } from './types/config'
import { glyphs } from './assets/icons'
import { mountDock } from './animations/runtime.js'
const icons = [Blocks, Layers, Palette, MousePointer2, MessageSquare, Dot, LayoutGrid, Settings2]
function Dialog() {
  const { dialog, doc } = useStudio()
  const ref = useRef<HTMLDialogElement>(null)
  const demo = useRef<HTMLDivElement>(null)
  const close = () => set({ dialog: '' })
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    const handle = demo.current ? mountDock(demo.current, doc.dock, glyphs, true) : null
    return () => {
      handle?.destroy()
      el.close()
    }
  }, [doc, dialog])
  return (
    <dialog ref={ref} aria-label={dialog} onCancel={close} className={dialog === 'Preview' ? 'demo' : ''}>
      <header>
        {dialog === 'Export' ? 'Export code' : dialog}
        <button title="Close" onClick={close}>
          <X />
        </button>
      </header>
      {dialog === 'Export' ? (
        <Export />
      ) : dialog === 'Preview' ? (
        <div className="demo-screen" ref={demo} />
      ) : dialog === 'Import' ? (
        <label className="btn file">
          Choose JSON file
          <input
            type="file"
            accept=".json"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              if (!file) return
              try {
                if (file.size > 16000000) throw Error('Choose a file smaller than 16 MB.')
                createProject(parse(await file.text()))
                close()
              } catch (error) {
                fail(error)
              }
            }}
          />
        </label>
      ) : dialog === 'Environment' ? (
        <Properties />
      ) : (
        <Icons />
      )}
    </dialog>
  )
}
export default function App() {
  const { doc, selected, dialog, drawer, panel, past, future, saving, message } = useStudio()
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') set({ drawer: '' })
      if (
        read().dialog ||
        (e.target instanceof Element && e.target.closest('input,textarea,select,.cm-editor'))
      )
        return
      if (!e.ctrlKey && !e.metaKey) return
      if (e.key === 'z') undo(e.shiftKey)
      else if (e.key === 'y') undo(true)
      else if (e.key === 'e') set({ dialog: 'Export' })
      else if (e.key === 'o') set({ dialog: 'Import' })
      else if (e.key === 'p') set({ dialog: 'Preview' })
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => set({ message: '' }), 3500)
    return () => clearTimeout(timer)
  }, [message])
  return (
    <div className="studio">
      <header className="toolbar">
        <div className="brand">
          <img src="./logo.svg" alt="" />
          DockForge
        </div>
        <span className="divider" />
        <input
          className="project-name"
          aria-label="Project name"
          maxLength={100}
          value={doc.dock.name}
          onChange={(e) => {
            if (e.target.value.trim()) change({ name: e.target.value })
          }}
        />
        <span className="save">
          {saving === 'Save failed' ? <CloudOff /> : <Check />}
          {saving}
        </span>
        <div className="grow" />
        <button className="mobile" title="Open tools" onClick={() => set({ drawer: 'left' })}>
          <PanelLeft />
        </button>
        <button title="Undo" disabled={!past.length} onClick={() => undo()}>
          <Undo2 />
        </button>
        <button title="Redo" disabled={!future.length} onClick={() => undo(true)}>
          <Redo2 />
        </button>
        <span className="divider" />
        <button className="btn" title="Preview" onClick={() => set({ dialog: 'Preview' })}>
          <Play />
          <span>Preview</span>
        </button>
        <a
          href="https://github.com/wqzx0/DockForge"
          target="_blank"
          rel="noopener noreferrer"
          title="GitHub"
          aria-label="GitHub"
          dangerouslySetInnerHTML={{ __html: glyphs.GitHub }}
        />
        <button className="btn primary" title="Export Code" onClick={() => set({ dialog: 'Export' })}>
          <Download />
          <span>Export Code</span>
        </button>
        <button className="mobile" title="Open properties" onClick={() => set({ drawer: 'right' })}>
          <PanelRight />
        </button>
      </header>
      <nav aria-label="Editor tools">
        {panels.map((name, i) => {
          const Icon = icons[i]
          return (
            <button
              key={name}
              aria-pressed={name === panel}
              onClick={() =>
                set({
                  panel: name,
                  drawer: name === 'Items' || name === 'Settings' || name === 'Presets' ? 'left' : 'right',
                })
              }
            >
              <Icon />
              {name}
            </button>
          )
        })}
      </nav>
      <aside className={'left ' + (drawer === 'left' ? 'open' : '')}>
        <header>
          {panel === 'Settings' || panel === 'Presets' ? panel : 'Layers'}
          <button title="Close tools" className="mobile" onClick={() => set({ drawer: '' })}>
            <X />
          </button>
        </header>
        <div className="scroll" key={panel}>
          {panel === 'Settings' || panel === 'Presets' ? <Library /> : <Items />}
        </div>
      </aside>
      <div className="middle">
        <Preview />
        <Code />
      </div>
      <aside className={'right ' + (drawer === 'right' ? 'open' : '')}>
        <header>
          {panel === 'Items' ? 'Properties' : panel === 'Presets' ? 'Appearance' : panel}
          <button className="mobile" title="Close properties" onClick={() => set({ drawer: '' })}>
            <X />
          </button>
        </header>
        <div className="scroll" key={panel + selected}>
          {panel === 'Items' ? <ItemEditor /> : <Properties />}
        </div>
      </aside>
      {dialog && <Dialog key={dialog} />}
      {message && (
        <div role="status" className="toast">
          {message}
        </div>
      )}
    </div>
  )
}
