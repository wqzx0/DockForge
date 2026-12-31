import { z } from 'zod'
z.config({ jitless: true })
const color = z.string().regex(/^#[a-fA-F0-9]{6}$/)
const num = (min: number, max: number) => z.number().min(min).max(max)
const pct = num(0, 100)
const label = z.string().max(100)
const image = z
  .string()
  .max(2800000)
  .regex(/^(?:data:image\/(?:png|webp|jpeg);base64,[A-Za-z0-9+/]+={0,2})?$/)
export const effects = [
  'Magnify',
  'Lift',
  'Bounce',
  'Scale',
  'Tilt',
  'Fade',
  'Glow',
  'Slide',
  'Spring',
  'Elastic',
  'None',
] as const
export const positions = [
  'Bottom center',
  'Top center',
  'Left center',
  'Right center',
  'Bottom left',
  'Bottom right',
  'Top left',
  'Top right',
  'Custom',
] as const
export const kinds = [
  'Navigation link',
  'External link',
  'Action button',
  'Separator',
  'Custom image',
  'Theme toggle',
] as const
export const icon = z.object({
  size: num(20, 96),
  color,
  hover: color,
  active: color,
  opacity: pct,
  rotation: num(-180, 180),
  stroke: num(0.5, 4),
  background: color,
  fill: pct,
  radius: num(0, 50),
  shadow: pct,
})
export const shadow = z.object({
  color,
  opacity: pct,
  x: num(-60, 60),
  y: num(-60, 60),
  blur: num(0, 100),
  spread: num(-30, 30),
  inset: z.boolean(),
})
export function safeUrl(url: string) {
  if (!url || /[\s\u0000-\u001f\\]/.test(url) || url.startsWith('//')) return false
  try {
    const parsed = new URL(url, 'https://local.invalid')
    return (
      ['http:', 'https:', 'mailto:', 'tel:'].includes(parsed.protocol) &&
      !parsed.username &&
      !parsed.password &&
      (!/^[a-z][a-z0-9+.-]*:/i.test(url) || /^(https?:\/\/|mailto:|tel:)/i.test(url))
    )
  } catch {
    return false
  }
}
export const item = z
  .object({
    id: z.string().regex(/^[a-zA-Z0-9_-]{1,60}$/),
    name: label.min(1),
    kind: z.enum(kinds),
    icon: label,
    image,
    url: z.string().max(2048).refine(safeUrl),
    tooltip: label,
    shortcut: label,
    newTab: z.boolean(),
    active: z.boolean(),
    disabled: z.boolean(),
    visible: z.boolean(),
    badge: z.boolean(),
    count: num(0, 9999).int(),
    effect: z.enum(['Global', ...effects]),
    style: icon.partial(),
  })
  .refine((i) => i.kind !== 'Custom image' || !!i.image)
export const config = z
  .object({
    name: label.min(1),
    items: z.array(item).max(64),
    surface: z.object({
      type: z.enum(['Solid', 'Transparent', 'Linear', 'Radial', 'Frosted', 'Noise', 'Image']),
      image,
      color,
      secondary: color,
      angle: num(0, 360),
      opacity: pct,
      glass: z.boolean(),
      blur: num(0, 80),
      saturation: num(0, 300),
      radius: num(0, 100),
      border: color,
      borderWidth: num(0, 10),
      borderOpacity: pct,
      padding: num(0, 50),
      gap: num(0, 40),
      width: num(0, 2400),
      height: num(0, 2400),
      maxWidth: num(100, 3000),
      margin: num(0, 120),
    }),
    shadows: z.array(shadow).max(5),
    icon,
    animation: z.object({
      effect: z.enum(effects),
      radius: num(10, 500),
      min: num(16, 100),
      max: num(20, 180),
      strength: num(0, 200),
      influence: num(0, 500),
      duration: num(0, 1500),
      delay: num(0, 600),
      stiffness: num(20, 600),
      damping: num(1, 80),
      mass: num(0.2, 5),
      easing: z.enum(['Ease', 'Linear', 'Ease out', 'Ease in out']),
      elevation: num(0, 60),
      rotation: num(0, 90),
      active: z.enum(['None', 'Lift', 'Pulse', 'Glow']),
      click: z.enum(['None', 'Press', 'Bounce', 'Spin']),
      entrance: z.enum(['None', 'Fade', 'Slide', 'Scale']),
    }),
    tooltip: z.object({
      enabled: z.boolean(),
      position: z.enum(['Auto', 'Top', 'Bottom', 'Left', 'Right']),
      color,
      background: color,
      font: z.enum(['System', 'Monospace', 'Serif', 'Sans-serif']),
      size: num(10, 24),
      radius: num(0, 30),
      border: color,
      shadow: z.boolean(),
      arrow: z.boolean(),
      delay: num(0, 2000),
      animation: z.enum(['None', 'Fade', 'Scale', 'Slide']),
      distance: num(0, 60),
    }),
    indicator: z.object({
      style: z.enum([
        'Dot',
        'Underline',
        'Pill',
        'Glow',
        'Icon background',
        'Border',
        'Floating indicator',
        'None',
      ]),
      color,
      width: num(2, 100),
      height: num(2, 60),
      opacity: pct,
      radius: num(0, 50),
      duration: num(0, 1500),
      position: z.enum(['Auto', 'Top', 'Bottom', 'Left', 'Right']),
    }),
    layout: z.object({
      position: z.enum(positions),
      orientation: z.enum(['Horizontal', 'Vertical']),
      mode: z.enum(['Fixed', 'Absolute', 'Inline']),
      x: pct,
      y: pct,
      autoHide: z.boolean(),
      hideDelay: num(100, 30000),
      breakpoint: num(240, 1500),
      mobileSize: num(20, 80),
      overflow: z.enum(['Scroll', 'Wrap', 'Fit']),
    }),
  })
  .refine(
    (c) =>
      new Set(c.items.map((i) => i.id)).size === c.items.length &&
      c.items.filter((i) => i.active).length <= 1 &&
      c.animation.max >= c.animation.min &&
      (c.surface.type !== 'Image' || !!c.surface.image),
  )
export type Dock = z.infer<typeof config>
export type Item = z.infer<typeof item>
export type IconStyle = z.infer<typeof icon>
export type Shadow = z.infer<typeof shadow>
export const uid = () => crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join('-')
export function parse(input: string) {
  if (input.length > 16000000) throw Error('Choose a configuration smaller than 16 MB.')
  const data = config.safeParse(JSON.parse(input))
  if (!data.success)
    throw Error('Invalid dock configuration. Check your settings, links and item identifiers.')
  return data.data
}
