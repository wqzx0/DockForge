import { useEffect, useRef, useState, type CSSProperties } from 'react'
import {
  Monitor,
  ZoomIn,
  ZoomOut,
  Maximize,
  Minimize,
  Sun,
  Frame,
  Grid2X2,
  Play,
  Wallpaper,
  Scan,
  Layers,
  Eye,
} from 'lucide-react'
import { motion } from 'motion/react'
import { mountDock } from '../animations/runtime.js'
import '../animations/dock.css'
import { glyphs } from '../assets/icons'
import { useStudio, devices, scenes, set, option, change } from '../stores/studio'
import { Pick } from './Fields'

function Mountains() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext('2d')!
    const w = 1600,
      h = 960
    let seed = 341
    const rand = () => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    for (let n = 0; n < 550; n++) {
      ctx.fillStyle = 'rgba(255,255,255,' + rand() * 0.65 + ')'
      ctx.beginPath()
      ctx.arc(rand() * w, rand() * h * 0.67, 0.3 + rand() * 1.3, 0, Math.PI * 2)
      ctx.fill()
    }
    const ridge = (x: number, y: number, x2: number, y2: number, rough: number): void => {
      if (x2 - x < 3) {
        ctx.lineTo(x2, y2)
        return
      }
      const middle = (y + y2) / 2 + (rand() - 0.5) * rough
      ridge(x, y, (x + x2) / 2, middle, rough * 0.61)
      ridge((x + x2) / 2, middle, x2, y2, rough * 0.61)
    }
    const peaks = [
      [480, 420, 525, 555, 485, 415, 512],
      [515, 622, 590, 650, 590, 520, 490],
      [580, 663, 702, 730, 665, 615, 560],
      [630, 745, 796, 811, 740, 700, 635],
      [720, 804, 875, 920, 841, 785, 740],
    ]
    peaks.forEach((ys, j) => {
      ctx.beginPath()
      ctx.moveTo(0, ys[0])
      for (let i = 1; i < ys.length; i++) ridge(((i - 1) * w) / 6, ys[i - 1], (i * w) / 6, ys[i], 155)
      ctx.lineTo(w, h)
      ctx.lineTo(0, h)
      ctx.closePath()
      const fog = ctx.createLinearGradient(0, ys[0], 0, h)
      fog.addColorStop(0, ['#7479a4', '#484c77', '#333859', '#20253e', '#111725'][j])
      fog.addColorStop(1, ['#cfabc8', '#b193cc', '#997da9', '#52577c', '#222840'][j])
      ctx.fillStyle = fog
      ctx.fill()
    })
  }, [])
  return <canvas aria-hidden="true" ref={ref} width={1600} height={960} />
}
const sizes: Record<string, [number, number]> = {
  Desktop: [1280, 800],
  Laptop: [1366, 768],
  Tablet: [768, 1024],
  Mobile: [390, 844],
}
export function Preview() {
  const { doc, options: o, compare } = useStudio()
  const d = compare ? doc.original : doc.dock
  const space = useRef<HTMLDivElement>(null)
  const screen = useRef<HTMLDivElement>(null)
  const handle = useRef<ReturnType<typeof mountDock> | null>(null)
  const [bounds, resize] = useState([800, 540])
  const [full, fullscreen] = useState(false)
  const [w, h] = sizes[o.device] ?? [o.width, o.height]
  const factor = Math.min((bounds[0] - 50) / w, (bounds[1] - 50) / h, 1) * o.zoom
  const desktop = o.device === 'Desktop'
  const width = desktop ? Math.max(260, bounds[0] - 48) : w
  const height = desktop ? Math.max(260, bounds[1] - 48) : h
  const scale = desktop ? o.zoom : factor
  useEffect(() => {
    const observer = new ResizeObserver(([e]) => resize([e.contentRect.width, e.contentRect.height]))
    observer.observe(space.current!)
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape') fullscreen(false)
    }
    window.addEventListener('keydown', close)
    return () => {
      observer.disconnect()
      window.removeEventListener('keydown', close)
    }
  }, [])
  useEffect(() => {
    const root = screen.current!
    const active = (e: Event) => {
      const id = (e as CustomEvent<{ id: string }>).detail.id
      if (!compare && !d.items.find((i) => i.id === id)?.active)
        change({ items: d.items.map((i) => ({ ...i, active: i.id === id })) })
    }
    root.addEventListener('dock:select', active)
    handle.current = mountDock(root, d, glyphs, true, !handle.current)
    return () => {
      handle.current?.destroy()
      root.removeEventListener('dock:select', active)
    }
  }, [d, compare])
  const scene = scenes.findIndex((s) => s === o.scene)
  const zoom = (v: number) => option({ zoom: Math.min(2, Math.max(0.5, v)) })
  return (
    <main className={full ? 'preview fullscreen' : 'preview'}>
      <div className="previewbar">
        <Monitor />
        <Pick name="Device" value={o.device} choices={devices} onChange={(device) => option({ device })} />
        <span className="muted dimensions">
          {Math.round(width)} × {Math.round(height)}
        </span>
        <div className="grow" />
        <button title="Environment" onClick={() => set({ dialog: 'Environment' })}>
          <Wallpaper />
        </button>
        <button title="Device frame" aria-pressed={o.frame} onClick={() => option({ frame: !o.frame })}>
          <Frame />
        </button>
        <button
          title="Alignment guides"
          aria-pressed={o.guides}
          onClick={() => option({ guides: !o.guides })}
        >
          <Grid2X2 />
        </button>
        <button title="Light mode" aria-pressed={o.light} onClick={() => option({ light: !o.light })}>
          <Sun />
        </button>
        <button title="Compare original" aria-pressed={compare} onClick={() => set({ compare: !compare })}>
          <Layers />
        </button>
        <button title="Replay entrance" onClick={() => handle.current?.replay()}>
          <Play />
        </button>
        <button
          title="Test auto-hide"
          aria-pressed={d.layout.autoHide}
          onClick={() => change({ layout: { ...d.layout, autoHide: !d.layout.autoHide } })}
        >
          <Eye />
        </button>
        <button title="Fullscreen" onClick={() => fullscreen(!full)}>
          {full ? <Minimize /> : <Maximize />}
        </button>
      </div>
      <div className="workspace" ref={space}>
        <div className="center" style={{ width: width * scale, height: height * scale }}>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25 }}
            ref={screen}
            className={'screen scene' + scene + (o.light ? ' light' : '') + (o.frame ? ' framed' : '')}
            style={
              {
                width,
                height,
                transform: 'scale(' + scale + ')',
                backgroundImage: scene === 7 ? 'url("' + o.wallpaper + '")' : undefined,
              } as CSSProperties
            }
          >
            {scene === 0 && (
              <>
                <div className="moon" />
                <Mountains />
              </>
            )}
            {[1, 2, 3].includes(scene) && (
              <div className="mock">
                <div>
                  <b>Workspace</b>
                  <span>Overview</span>
                  <span>Projects</span>
                  <span>Contact</span>
                </div>
                {scene === 3 ? (
                  <div className="dashboard">
                    <b>Overview</b>
                    <div>
                      {[1, 2, 3].map((n) => (
                        <i key={n} />
                      ))}
                    </div>
                    <section />
                  </div>
                ) : (
                  <div className="intro">
                    Selected work<span>Design & development</span>
                  </div>
                )}
              </div>
            )}
            {o.guides && <div className="guide" />}
          </motion.div>
        </div>
      </div>
      <div className="previewfoot">
        <span className="live">
          <i />
          {compare ? 'Original' : 'Live preview'}
        </span>
        <div className="grow" />
        <button title="Zoom out" onClick={() => zoom(o.zoom - 0.1)}>
          <ZoomOut />
        </button>
        <button title="Reset zoom" onClick={() => zoom(1)}>
          {Math.round(o.zoom * 100)}%
        </button>
        <button title="Zoom in" onClick={() => zoom(o.zoom + 0.1)}>
          <ZoomIn />
        </button>
        <button title="Fit to viewport" onClick={() => zoom(1)}>
          <Scan />
        </button>
      </div>
    </main>
  )
}
