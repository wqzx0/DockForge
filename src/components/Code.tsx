import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronUp, ChevronDown, Copy, Download, Code2 } from 'lucide-react'
import { useStudio, notify, fail, set } from '../stores/studio'
import { generate, formats, type Format, saveFiles } from '../generators/source'
import { Pick } from './Fields'
function Viewer({ file, source }: { file: string; source: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let active = true
    let dispose: (() => void) | undefined
    import('./highlight').then(({ highlight }) => {
      if (active && ref.current) dispose = highlight(ref.current, file, source)
    }).catch(fail)
    return () => {
      active = false
      dispose?.()
    }
  }, [file, source])
  return <div ref={ref} className="viewer" />
}
export function Code() {
  const { doc, code } = useStudio()
  const [format, choose] = useState<Format>('HTML + CSS + JS')
  const [tab, select] = useState('')
  const files = useMemo(() => (code ? generate(doc.dock, format) : {}), [code, doc.dock, format])
  const file = Object.hasOwn(files, tab)
    ? tab
    : Object.keys(files).find((key) => /^(Dock\.|index\.html|dock\.json)/.test(key))
  const copy = (source: string) =>
    navigator.clipboard
      .writeText(source)
      .then(() => notify('Copied to clipboard'))
      .catch(fail)
  return (
    <section className={'code-panel' + (code ? ' expanded' : '')}>
      <div className="codebar">
        <button className="code-toggle" onClick={() => set({ code: !code })}>
          <Code2 />
          Source code{code ? <ChevronDown /> : <ChevronUp />}
        </button>
        <div className="grow" />
        <Pick name="Framework" value={format} choices={formats} onChange={(v) => choose(v as Format)} />
        <button
          title="Copy complete component"
          onClick={() =>
            copy(
              Object.entries(code ? files : generate(doc.dock, format))
                .map(([n, s]) => format === 'JSON' ? s : '// ' + n + '\n' + s)
                .join('\n\n'),
            )
          }
        >
          <Copy />
        </button>
        <button title="Download source" onClick={() => saveFiles(doc.dock, format).catch(fail)}>
          <Download />
        </button>
      </div>
      {code && file && (
        <>
          <div className="tabs">
            {Object.keys(files).map((n) => (
              <button key={n} aria-pressed={file === n} onClick={() => select(n)}>
                {n}
              </button>
            ))}
            <button title="Copy file" onClick={() => copy(files[file])}>
              <Copy />
            </button>
          </div>
          <Viewer file={file} source={files[file]} />
        </>
      )}
    </section>
  )
}
export function Export() {
  const { doc } = useStudio()
  const [format, choose] = useState<Format>('HTML + CSS + JS')
  return (
    <>
      <Pick name="Target" choices={formats} value={format} onChange={(v) => choose(v as Format)} />
      <p>
        {format === 'JSON'
          ? 'Download an editable DockForge configuration.'
          : 'The package includes the component, styles, icons, animation runtime and setup instructions.'}
      </p>
      <button className="btn primary" onClick={() => saveFiles(doc.dock, format).catch(fail)}>
        <Download />
        {format === 'JSON' ? 'Download JSON' : 'Download ZIP'}
      </button>
      <button className="btn" onClick={() => saveFiles(doc.dock, 'JSON').catch(fail)}>
        Export configuration
      </button>
    </>
  )
}
