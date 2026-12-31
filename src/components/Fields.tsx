import { useState, useEffect, type ReactNode } from 'react'
import { ChevronDown, RotateCcw } from 'lucide-react'
import { fail } from '../stores/studio'
import { upload } from '../utilities/images'
export function Pick({
  name,
  value,
  choices,
  onChange,
}: {
  name: string
  value: string
  choices: readonly string[]
  onChange: (value: string) => void
}) {
  return (
    <label className="field">
      {name}
      <span className="select">
        <select aria-label={name} value={value} onChange={(e) => onChange(e.target.value)}>
          {choices.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <ChevronDown />
      </span>
    </label>
  )
}
export function Toggle({
  name,
  value,
  onChange,
}: {
  name: string
  value: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <label className="field">
      {name}
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />
    </label>
  )
}
export function Text({
  name,
  value,
  onChange,
  valid = (v: string) => v.trim().length > 0,
  max = 100,
}: {
  name: string
  value: string
  onChange: (v: string) => void
  valid?: (v: string) => boolean
  max?: number
}) {
  const [draft, setDraft] = useState(value)
  useEffect(() => setDraft(value), [value])
  return (
    <label className="field text">
      {name}
      <input
        aria-invalid={!valid(draft)}
        value={draft}
        maxLength={max}
        onChange={(e) => {
          setDraft(e.target.value)
          if (valid(e.target.value)) onChange(e.target.value)
        }}
        onBlur={() => setDraft(value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
        }}
      />
    </label>
  )
}
export function Color({
  name,
  value,
  onChange,
}: {
  name: string
  value: string
  onChange: (v: string) => void
}) {
  return (
    <div className="field">
      {name}
      <div className="color">
        <input
          type="color"
          aria-label={name + ' picker'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <Text
          name={name + ' hex'}
          value={value.toUpperCase()}
          valid={(v) => /^#[\da-f]{6}$/i.test(v)}
          max={7}
          onChange={onChange}
        />
      </div>
    </div>
  )
}
export function Slider({
  name,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  name: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (v: number) => void
}) {
  const [draft, setDraft] = useState(String(value))
  useEffect(() => setDraft(String(value)), [value])
  const commit = (v: string) => {
    const n = Number(v)
    if (v === '' || !Number.isFinite(n)) return value
    const next = Math.max(min, Math.min(max, Number((Math.round(n / step) * step).toFixed(2))))
    if (next !== value) onChange(next)
    return next
  }
  return (
    <div className="field">
      {name}
      <div className="slider">
        <input
          aria-label={name}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => commit(e.target.value)}
        />
        <input
          aria-label={name + ' value'}
          type="number"
          min={min}
          max={max}
          step={step}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => {
            setDraft(String(commit(draft)))
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
          }}
        />
      </div>
    </div>
  )
}
export function Section({
  name,
  children,
  reset,
  closed = false,
}: {
  name: string
  children: ReactNode
  reset?: () => void
  closed?: boolean
}) {
  return (
    <details open={!closed}>
      <summary>
        <ChevronDown />
        {name}
        {reset && (
          <button
            title={'Reset ' + name}
            onClick={(e) => {
              e.preventDefault()
              reset()
            }}
          >
            <RotateCcw />
          </button>
        )}
      </summary>
      <div className="fields">{children}</div>
    </details>
  )
}
export function Upload({
  name,
  onChange,
  wallpaper = false,
}: {
  name: string
  onChange: (image: string) => void
  wallpaper?: boolean
}) {
  return (
    <label className="btn file">
      {name}
      <input
        type="file"
        accept="image/png,image/webp,image/svg+xml,image/jpeg"
        onChange={async (e) => {
          const input = e.target.files?.[0]
          e.target.value = ''
          if (input)
            try {
              onChange(await upload(input, wallpaper))
            } catch (err) {
              fail(err)
            }
        }}
      />
    </label>
  )
}
export type Spec = [string, string, number?, number?, number?]
export function Fields({
  spec,
  values,
  update,
}: {
  spec: Spec[]
  values: object
  update: (k: string, v: string | number | boolean) => void
}) {
  const map = values as Record<string, string | number | boolean>
  return (
    <>
      {spec.map(([key, name, min, max, step]) => {
        const value = map[key]
        if (typeof value === 'boolean')
          return <Toggle key={key} name={name} value={value} onChange={(v) => update(key, v)} />
        if (typeof value === 'string')
          return <Color key={key} name={name} value={value} onChange={(v) => update(key, v)} />
        return (
          <Slider
            key={key}
            name={name}
            value={value}
            min={min!}
            max={max!}
            step={step}
            onChange={(v) => update(key, v)}
          />
        )
      })}
    </>
  )
}
