import { useState } from 'react'
import { Star, Trash2, Shuffle, Copy, RotateCcw, Plus, Upload, Download } from 'lucide-react'
import { presets, random } from '../presets'
import { useStudio, open, createProject, change, set, clearData, toggle } from '../stores/studio'
import { uid } from '../types/config'
import { Pick } from './Fields'
import { Glyph } from './Items'
import { saveFiles } from '../generators/source'

export function Library() {
  const { doc, custom, recent, favorite, panel, projects } = useStudio()
  const [filter, choose] = useState('All presets')
  const list = [...custom, ...presets.map((dock, i) => ({ id: 'preset-' + i, dock, original: dock }))]
  const shown =
    filter === 'Recent'
      ? recent.flatMap((id) => list.filter((t) => t.id === id))
      : list.filter(
          (t) =>
            filter === 'All presets' ||
            (filter === 'Favorites' ? favorite.includes(t.id) : custom.includes(t)),
        )
  if (panel === 'Settings')
    return (
      <>
        <button className="btn" onClick={() => createProject({ ...presets[0], name: 'New dock' })}>
          <Plus />
          New project
        </button>
        <button className="btn" onClick={() => set({ dialog: 'Import' })}>
          <Upload />
          Import JSON
        </button>
        <button className="btn" onClick={() => saveFiles(doc.dock, 'JSON')}>
          <Download />
          Export JSON
        </button>
        <div className="list-heading">Local projects</div>
        {[doc, ...projects].map((p) => (
          <div className="row" key={p.id}>
            <button className="project" disabled={p.id === doc.id} onClick={() => open(p)}>
              {p.dock.name}
            </button>
            {p.id !== doc.id && (
              <button
                title="Delete project"
                onClick={() => {
                  if (confirm('Delete this project?'))
                    set({ projects: projects.filter((x) => x.id !== p.id) })
                }}
              >
                <Trash2 />
              </button>
            )}
          </div>
        ))}
        <button className="btn" onClick={clearData}>
          Clear local data
        </button>
      </>
    )
  return (
    <>
      <Pick
        name="Library"
        value={filter}
        choices={['All presets', 'Favorites', 'Recent', 'Custom']}
        onChange={choose}
      />
      <div className="actions">
        <button className="btn grow" onClick={() => createProject(random())}>
          <Shuffle />
          Random
        </button>
        <button
          className="btn"
          title="Duplicate preset"
          onClick={() => createProject({ ...doc.dock, name: doc.dock.name.slice(0, 94) + ' copy' })}
        >
          <Copy />
        </button>
        <button className="btn" title="Reset to default" onClick={() => change(doc.original)}>
          <RotateCcw />
        </button>
      </div>
      <button
        className="btn"
        onClick={() => {
          set({ custom: [{ ...doc, id: uid() }, ...custom] })
          choose('Custom')
        }}
      >
        <Plus />
        Save as preset
      </button>
      {shown.map((p) => (
        <div className="preset" key={p.id}>
          <button
            className="thumbnail"
            onClick={() => {
              set({ recent: [p.id, ...recent.filter((id) => id !== p.id)].slice(0, 10) })
              createProject(p.dock)
            }}
          >
            <span
              style={{
                background: p.dock.surface.color,
                borderRadius: p.dock.surface.radius / 2,
                gap: p.dock.surface.gap / 3,
              }}
            >
              {p.dock.items.slice(0, 5).map((i) => (
                <Glyph key={i.id} item={{ ...i, style: { ...p.dock.icon, ...i.style } }} />
              ))}
            </span>
          </button>
          <div className="row">
            <span>{p.dock.name}</span>
            <button
              title="Favorite preset"
              aria-pressed={favorite.includes(p.id)}
              onClick={() => set({ favorite: toggle(favorite, p.id) })}
            >
              <Star />
            </button>
            {custom.includes(p) && (
              <button title="Delete preset" onClick={() => set({ custom: custom.filter((x) => x !== p) })}>
                <Trash2 />
              </button>
            )}
          </div>
        </div>
      ))}
      {!shown.length && <p>No presets in this collection.</p>}
    </>
  )
}
