const tags = new Set(
  'svg g path circle ellipse rect polygon polyline line title desc defs linearGradient radialGradient stop clipPath'.split(
    ' ',
  ),
)
const attrs = new Set(
  'xmlns viewBox width height x y x1 y1 x2 y2 d points rx ry r cx cy fx fy fill fill-opacity fill-rule stroke stroke-width stroke-linecap stroke-linejoin stroke-opacity opacity transform gradientUnits gradientTransform offset stop-color stop-opacity id clip-path preserveAspectRatio'.split(
    ' ',
  ),
)
export function sanitizeSvg(source: string) {
  if (/<!DOCTYPE|<!ENTITY/i.test(source)) throw Error('SVG declarations are not allowed.')
  const doc = new DOMParser().parseFromString(source, 'image/svg+xml')
  const root = doc.documentElement
  if (
    root.localName !== 'svg' ||
    root.namespaceURI !== 'http://www.w3.org/2000/svg' ||
    doc.querySelector('parsererror')
  )
    throw Error('Invalid SVG.')
  for (const el of [root, ...root.querySelectorAll('*')]) {
    if (!tags.has(el.localName) || el.namespaceURI !== root.namespaceURI) {
      el.remove()
      continue
    }
    for (const a of Array.from(el.attributes)) {
      if (
        !attrs.has(a.name) ||
        a.value.includes('\\') ||
        (/url\s*\(/i.test(a.value) && !/^url\(#[\w-]+\)$/.test(a.value))
      )
        el.removeAttribute(a.name)
    }
  }
  if (!root.hasAttribute('viewBox'))
    root.setAttribute(
      'viewBox',
      '0 0 ' +
        (Number(root.getAttribute('width')) || 256) +
        ' ' +
        (Number(root.getAttribute('height')) || 256),
    )
  root.setAttribute('width', '512')
  root.setAttribute('height', '512')
  return new XMLSerializer().serializeToString(root)
}
export async function upload(file: File, wallpaper = false) {
  if (file.size > 5000000) throw Error('Choose an image under 5 MB.')
  const svg = file.type === 'image/svg+xml' || /\.svg$/i.test(file.name)
  if (!svg && !['image/png', 'image/webp', 'image/jpeg'].includes(file.type))
    throw Error('Choose a PNG, WebP, JPEG or SVG.')
  const blob = svg ? new Blob([sanitizeSvg(await file.text())], { type: 'image/svg+xml' }) : file
  const url = URL.createObjectURL(blob)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const scale = Math.min(1, (wallpaper ? 1920 : 512) / Math.max(img.width, img.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.width * scale))
    canvas.height = Math.max(1, Math.round(img.height * scale))
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    const image = canvas.toDataURL('image/webp', 0.94)
    if (image.length > 2800000) throw Error('Please use a smaller image.')
    return image
  } finally {
    URL.revokeObjectURL(url)
  }
}
