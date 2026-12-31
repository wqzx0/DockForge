import { type Dock, type Item, type Shadow, uid, effects } from '../types/config'
export const shade: Shadow = { color: '#000000', opacity: 32, x: 0, y: 12, blur: 36, spread: 0, inset: false }
export function makeItem(name = 'Home', background = '#4c72ee'): Item {
  return {
    id: uid(),
    name,
    icon: name,
    kind: 'Navigation link',
    url: '#' + name.toLowerCase().replaceAll(' ', '-'),
    tooltip: '',
    shortcut: '',
    newTab: false,
    active: false,
    disabled: false,
    visible: true,
    badge: false,
    count: 1,
    image: '',
    effect: 'Global',
    style: { background },
  }
}
const items = [
  ['Home', '#4578ff'],
  ['Search', '#865cec'],
  ['Mail', '#28a9ed'],
  ['Calendar', '#ed585e'],
  ['Folder', '#efaf43'],
  ['Terminal', '#31343d'],
  ['GitHub', '#292834'],
  ['Settings', '#707786'],
].map(([name, bg], n) => ({
  ...makeItem(name, bg),
  active: n === 0,
  badge: n === 2,
  count: 3,
  ...(name === 'GitHub' ? { url: 'https://github.com/', newTab: true, kind: 'External link' as const } : {}),
}))
const base: Dock = {
  name: 'Aurora',
  items,
  surface: {
    type: 'Frosted',
    image: '',
    color: '#252739',
    secondary: '#6756bf',
    opacity: 60,
    angle: 120,
    glass: true,
    blur: 24,
    saturation: 150,
    radius: 24,
    border: '#ffffff',
    borderWidth: 1,
    borderOpacity: 24,
    padding: 12,
    gap: 10,
    width: 0,
    height: 0,
    maxWidth: 1200,
    margin: 34,
  },
  shadows: [shade, { ...shade, inset: true, y: 1, blur: 1, color: '#ffffff', opacity: 15 }],
  icon: {
    size: 48,
    color: '#ffffff',
    hover: '#ffffff',
    active: '#ffffff',
    opacity: 100,
    rotation: 0,
    stroke: 1.9,
    background: '#373845',
    fill: 100,
    radius: 28,
    shadow: 24,
  },
  animation: {
    effect: 'Magnify',
    radius: 120,
    min: 32,
    max: 80,
    strength: 80,
    influence: 180,
    duration: 220,
    delay: 0,
    stiffness: 300,
    damping: 26,
    mass: 1,
    easing: 'Ease out',
    elevation: 12,
    rotation: 12,
    active: 'None',
    click: 'Press',
    entrance: 'Slide',
  },
  tooltip: {
    enabled: true,
    position: 'Auto',
    color: '#ffffff',
    background: '#151519',
    font: 'System',
    size: 12,
    radius: 8,
    border: '#414146',
    shadow: true,
    arrow: true,
    delay: 160,
    animation: 'Slide',
    distance: 12,
  },
  indicator: {
    style: 'Dot',
    color: '#ffffff',
    width: 5,
    height: 5,
    opacity: 90,
    radius: 8,
    duration: 180,
    position: 'Auto',
  },
  layout: {
    position: 'Bottom center',
    orientation: 'Horizontal',
    mode: 'Fixed',
    x: 50,
    y: 50,
    autoHide: false,
    hideDelay: 3000,
    breakpoint: 560,
    mobileSize: 34,
    overflow: 'Fit',
  },
}
type Preset = [
  string,
  string,
  Dock['surface']['type'],
  number,
  number,
  number,
  Dock['animation']['effect'],
  Dock['indicator']['style'],
  boolean,
]
const designs: Preset[] = [
  ['Aurora', '#252739', 'Frosted', 24, 48, 10, 'Magnify', 'Dot', true],
  ['Minimal', '#f7f7f7', 'Solid', 14, 36, 12, 'Lift', 'Underline', false],
  ['Glass', '#7683b1', 'Frosted', 38, 42, 18, 'Spring', 'Glow', false],
  ['Carbon', '#15171b', 'Noise', 12, 42, 6, 'Scale', 'Border', false],
  ['Neon', '#18162f', 'Radial', 22, 44, 14, 'Glow', 'Pill', true],
  ['Floating', '#252733', 'Transparent', 0, 50, 16, 'Bounce', 'Floating indicator', true],
  ['Slate', '#313741', 'Solid', 16, 40, 4, 'Slide', 'Icon background', false],
  ['Compact', '#0e1013', 'Solid', 12, 30, 4, 'Fade', 'Dot', false],
  ['Halo', '#ffffff', 'Frosted', 60, 46, 8, 'Tilt', 'Glow', true],
  ['Midnight', '#101f39', 'Linear', 16, 44, 10, 'Elastic', 'Underline', false],
  ['Berry', '#a23777', 'Linear', 26, 44, 12, 'Spring', 'Pill', false],
  ['Orbit', '#352c46', 'Radial', 38, 50, 8, 'Scale', 'Border', true],
  ['Monochrome', '#141414', 'Solid', 10, 42, 12, 'None', 'Dot', false],
  ['Terminal', '#071d13', 'Noise', 4, 38, 10, 'Lift', 'Underline', false],
  ['Vertical', '#151722', 'Frosted', 20, 38, 9, 'Magnify', 'Dot', true],
  ['Paper', '#f2eade', 'Solid', 24, 40, 14, 'Tilt', 'Icon background', false],
]
export const presets = designs.map(([name, color, type, radius, size, gap, effect, style, tiles], i) => {
  const t = structuredClone(base)
  const light = [1, 15].includes(i)
  t.name = name
  Object.assign(t.surface, {
    color,
    type,
    radius,
    gap,
    opacity: type === 'Frosted' ? 52 : 96,
    glass: type === 'Frosted',
    padding: gap + 3,
    secondary: i === 10 ? '#622eaa' : '#283778',
    border: light ? '#222222' : '#ffffff',
  })
  const ink = light ? '#222228' : i === 13 ? '#50f189' : '#ffffff'
  Object.assign(t.icon, {
    size,
    color: ink,
    active: ink,
    hover: ink,
    fill: tiles ? 100 : 0,
    radius: i === 8 || i === 11 ? 50 : i === 3 ? 12 : 28,
    stroke: i === 12 ? 1.5 : 2,
    shadow: tiles ? 22 : 0,
  })
  Object.assign(t.animation, {
    effect,
    min: Math.min(size, 32),
    max: size + 28,
    elevation: (i % 3) * 5 + 5,
    entrance: i % 2 ? 'Fade' : 'Slide',
  })
  Object.assign(t.indicator, { style, color: ink, width: style === 'Underline' ? 20 : 5 })
  if (i === 14) Object.assign(t.layout, { orientation: 'Vertical', position: 'Left center' })
  if (i === 13)
    t.items = t.items.filter((x) => ['Home', 'Terminal', 'Folder', 'GitHub', 'Settings'].includes(x.name))
  if (i === 7) t.items = t.items.slice(0, 5)
  if (i === 0) {
    t.surface.opacity = 60
    t.surface.padding = 12
    t.animation.max = 80
    t.animation.elevation = 12
  }
  return t
})
export function random() {
  const pick = <T>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)]
  const t = structuredClone(pick(presets))
  const hue = () =>
    '#' +
    Math.floor(Math.random() * 0xffffff)
      .toString(16)
      .padStart(6, '0')
  t.surface.color = hue()
  t.surface.secondary = hue()
  t.surface.radius = Math.round(Math.random() * 40)
  t.animation.effect = pick(effects)
  t.name = 'Remix'
  return t
}
