import { Plus, Trash2 } from 'lucide-react'
import { change, useStudio, option, scenes } from '../stores/studio'
import { type Dock, effects, positions } from '../types/config'
import { shade } from '../presets'
import { Section, Fields, Pick, Upload, type Spec } from './Fields'

export const iconFields: Spec[] = [
  ['size', 'Size', 20, 96],
  ['color', 'Color'],
  ['hover', 'Hover'],
  ['active', 'Active'],
  ['opacity', 'Opacity', 0, 100],
  ['rotation', 'Rotation', -180, 180],
  ['stroke', 'Stroke', 0.5, 4, 0.1],
  ['background', 'Background'],
  ['fill', 'Fill opacity', 0, 100],
  ['radius', 'Radius', 0, 50],
  ['shadow', 'Shadow', 0, 100],
]
const shadowFields: Spec[] = [
  ['color', 'Color'],
  ['opacity', 'Opacity', 0, 100],
  ['x', 'Offset X', -60, 60],
  ['y', 'Offset Y', -60, 60],
  ['blur', 'Blur', 0, 100],
  ['spread', 'Spread', -30, 30],
  ['inset', 'Inner shadow'],
]
const sides = ['Auto', 'Top', 'Bottom', 'Left', 'Right']
export function Properties() {
  const { doc, options, dialog, panel: current } = useStudio()
  const panel = dialog === 'Environment' ? 'Settings' : current
  const d = doc.dock
  function update<K extends Exclude<keyof Dock, 'name'>>(key: K, patch: Partial<Dock[K]>) {
    change({ [key]: { ...d[key], ...patch } })
  }
  function fields(key: Exclude<keyof Dock, 'name'>, spec: Spec[]) {
    return <Fields spec={spec} values={d[key]} update={(k, v) => update(key, { [k]: v })} />
  }
  function section(key: Exclude<keyof Dock, 'name'>, name: string, spec: Spec[], closed = false) {
    return (
      <Section name={name} closed={closed} reset={() => change({ [key]: doc.original[key] })}>
        {fields(key, spec)}
      </Section>
    )
  }
  const { surface: s, animation: a, indicator: i, layout: l, tooltip: t } = d
  if (panel === 'Appearance' || panel === 'Presets')
    return (
      <>
        <Section name="Surface" reset={() => change({ surface: doc.original.surface })}>
          <Pick
            name="Background type"
            choices={[
              'Solid',
              'Transparent',
              'Linear',
              'Radial',
              'Frosted',
              'Noise',
              ...(s.image ? ['Image'] : []),
            ]}
            value={s.type}
            onChange={(v) => update('surface', { type: v as typeof s.type })}
          />
          <Upload
            name="Upload background"
            wallpaper
            onChange={(image) => update('surface', { image, type: 'Image' })}
          />
          {fields('surface', [
            ['color', 'Background'],
            ...(['Linear', 'Radial'].includes(s.type) ? ([['secondary', 'Secondary']] as Spec[]) : []),
            ...(s.type === 'Linear' ? ([['angle', 'Direction', 0, 360]] as Spec[]) : []),
            ['opacity', 'Opacity', 0, 100],
            ['glass', 'Glass effect'],
            ['blur', 'Blur', 0, 80],
            ['saturation', 'Saturation', 0, 300],
          ])}
        </Section>
        {section(
          'surface',
          'Border & spacing',
          [
            ['radius', 'Radius', 0, 100],
            ['border', 'Border color'],
            ['borderWidth', 'Border width', 0, 10],
            ['borderOpacity', 'Border opacity', 0, 100],
            ['padding', 'Padding', 0, 50],
            ['gap', 'Item spacing', 0, 40],
          ],
          true,
        )}
        {section('icon', 'Global icons', iconFields, true)}
        <Section name="Shadows" closed reset={() => change({ shadows: doc.original.shadows })}>
          <div className="actions">
            {['Soft', 'Deep', 'Inset'].map((name, n) => (
              <button
                className="btn"
                key={name}
                onClick={() =>
                  change({
                    shadows: [{ ...shade, opacity: [25, 60, 45][n], inset: n === 2, blur: [20, 50, 12][n] }],
                  })
                }
              >
                {name}
              </button>
            ))}
          </div>
          {d.shadows.map((v, n) => (
            <Section key={n} name={'Layer ' + (n + 1)} closed={n > 0}>
              <Fields
                spec={shadowFields}
                values={v}
                update={(k, value) =>
                  change({
                    shadows: d.shadows.map((layer, j) => (n === j ? { ...layer, [k]: value } : layer)),
                  })
                }
              />
              <button
                className="btn"
                onClick={() => change({ shadows: d.shadows.filter((_, j) => j !== n) })}
              >
                <Trash2 />
                Remove shadow
              </button>
            </Section>
          ))}
          <button
            className="btn"
            disabled={d.shadows.length >= 5}
            onClick={() => change({ shadows: [...d.shadows, shade] })}
          >
            <Plus />
            Add shadow
          </button>
        </Section>
      </>
    )
  if (panel === 'Animations')
    return (
      <>
        <Section name="Hover motion" reset={() => change({ animation: doc.original.animation })}>
          <Pick
            name="Effect"
            value={a.effect}
            choices={effects}
            onChange={(v) => update('animation', { effect: v as typeof a.effect })}
          />
          {fields('animation', [
            ['duration', 'Duration (ms)', 0, 1500],
            ['delay', 'Delay (ms)', 0, 600],
            ['elevation', 'Elevation', 0, 60],
            ['rotation', 'Rotation', 0, 90],
          ])}
          <Pick
            name="Easing"
            choices={['Ease', 'Linear', 'Ease out', 'Ease in out']}
            value={a.easing}
            onChange={(v) => update('animation', { easing: v as typeof a.easing })}
          />
        </Section>
        {section(
          'animation',
          'Magnification',
          [
            ['radius', 'Radius', 10, 500],
            ['min', 'Minimum size', 16, Math.min(100, a.max)],
            ['max', 'Maximum size', Math.max(20, a.min), 180],
            ['strength', 'Strength', 0, 200],
            ['influence', 'Influence', 0, 500],
          ],
          a.effect !== 'Magnify',
        )}
        {section(
          'animation',
          'Spring physics',
          [
            ['stiffness', 'Stiffness', 20, 600],
            ['damping', 'Damping', 1, 80],
            ['mass', 'Mass', 0.2, 5, 0.1],
          ],
          !['Elastic', 'Spring'].includes(a.effect),
        )}
        <Section name="Interactions">
          <Pick
            name="Active"
            choices={['None', 'Lift', 'Pulse', 'Glow']}
            value={a.active}
            onChange={(v) => update('animation', { active: v as typeof a.active })}
          />
          <Pick
            name="Click"
            choices={['None', 'Press', 'Bounce', 'Spin']}
            value={a.click}
            onChange={(v) => update('animation', { click: v as typeof a.click })}
          />
          <Pick
            name="Entrance"
            choices={['None', 'Fade', 'Slide', 'Scale']}
            value={a.entrance}
            onChange={(v) => update('animation', { entrance: v as typeof a.entrance })}
          />
        </Section>
      </>
    )
  if (panel === 'Tooltips')
    return (
      <Section name="Tooltip" reset={() => change({ tooltip: doc.original.tooltip })}>
        {fields('tooltip', [['enabled', 'Enabled']])}
        <Pick
          name="Position"
          choices={sides}
          value={t.position}
          onChange={(v) => update('tooltip', { position: v as typeof t.position })}
        />
        <Pick
          name="Font"
          choices={['System', 'Monospace', 'Serif', 'Sans-serif']}
          value={t.font}
          onChange={(v) => update('tooltip', { font: v as typeof t.font })}
        />
        {fields('tooltip', [
          ['size', 'Font size', 10, 24],
          ['background', 'Background'],
          ['color', 'Text'],
          ['border', 'Border'],
          ['radius', 'Radius', 0, 30],
          ['shadow', 'Shadow'],
          ['arrow', 'Arrow'],
          ['delay', 'Delay (ms)', 0, 2000],
          ['distance', 'Distance', 0, 60],
        ])}
        <Pick
          name="Animation"
          choices={['None', 'Fade', 'Scale', 'Slide']}
          value={t.animation}
          onChange={(v) => update('tooltip', { animation: v as typeof t.animation })}
        />
      </Section>
    )
  if (panel === 'Indicators')
    return (
      <Section name="Active indicator" reset={() => change({ indicator: doc.original.indicator })}>
        <Pick
          name="Style"
          choices={[
            'Dot',
            'Underline',
            'Pill',
            'Glow',
            'Icon background',
            'Border',
            'Floating indicator',
            'None',
          ]}
          value={i.style}
          onChange={(v) => update('indicator', { style: v as typeof i.style })}
        />
        <Pick
          name="Position"
          choices={sides}
          value={i.position}
          onChange={(v) => update('indicator', { position: v as typeof i.position })}
        />
        {fields('indicator', [
          ['color', 'Color'],
          ['width', 'Width', 2, 100],
          ['height', 'Height', 2, 60],
          ['opacity', 'Opacity', 0, 100],
          ['radius', 'Radius', 0, 50],
          ['duration', 'Duration (ms)', 0, 1500],
        ])}
      </Section>
    )
  if (panel === 'Layout')
    return (
      <>
        <Section name="Position" reset={() => change({ layout: doc.original.layout })}>
          <Pick
            name="Position"
            choices={positions}
            value={l.position}
            onChange={(v) => update('layout', { position: v as typeof l.position })}
          />
          <Pick
            name="Orientation"
            choices={['Horizontal', 'Vertical']}
            value={l.orientation}
            onChange={(v) => update('layout', { orientation: v as typeof l.orientation })}
          />
          <Pick
            name="Mode"
            choices={['Fixed', 'Absolute', 'Inline']}
            value={l.mode}
            onChange={(v) => update('layout', { mode: v as typeof l.mode })}
          />
          {l.position === 'Custom' &&
            fields('layout', [
              ['x', 'X (%)', 0, 100],
              ['y', 'Y (%)', 0, 100],
            ])}
          {fields('surface', [
            ['margin', 'Outer margin', 0, 120],
            ['width', 'Width', 0, 2400],
            ['height', 'Height', 0, 2400],
            ['maxWidth', 'Max width', 100, 3000],
          ])}
          <p>Width and height use automatic sizing at zero.</p>
        </Section>
        <Section name="Responsive">
          <Pick
            name="Overflow"
            choices={['Fit', 'Scroll', 'Wrap']}
            value={l.overflow}
            onChange={(v) => update('layout', { overflow: v as typeof l.overflow })}
          />
          {fields('layout', [
            ['breakpoint', 'Breakpoint', 240, 1500],
            ['mobileSize', 'Mobile size', 20, 80],
            ['autoHide', 'Auto-hide'],
            ['hideDelay', 'Delay (ms)', 100, 30000],
          ])}
        </Section>
      </>
    )
  return (
    <Section name="Preview settings">
      <Pick
        name="Environment"
        choices={options.wallpaper ? scenes : scenes.slice(0, -1)}
        value={options.scene}
        onChange={(scene) => option({ scene })}
      />
      <Upload
        name="Upload wallpaper"
        wallpaper
        onChange={(wallpaper) => option({ wallpaper, scene: scenes[7] })}
      />
      <Fields
        spec={[
          ['frame', 'Device frame'],
          ['guides', 'Guides'],
          ['light', 'Light mode'],
          ['width', 'Viewport width', 240, 1920],
          ['height', 'Viewport height', 240, 1440],
        ]}
        values={options}
        update={(k, v) =>
          option({ [k]: v, ...(['width', 'height'].includes(k) ? { device: 'Custom' } : {}) })
        }
      />
    </Section>
  )
}
