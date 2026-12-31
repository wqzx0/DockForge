// Standalone browser runtime. All inputs come from the validated configuration.
export function mountDock(host, config, icons, preview = false, entrance = true) {
  const { surface: s, layout: l, animation: a, tooltip: t, indicator: i } = config
  const vertical = l.orientation === 'Vertical'
  const axis = vertical ? 'y' : 'x'
  const px = (n) => n + 'px'
  const color = (c, p) =>
    c +
    Math.round((p * 255) / 100)
      .toString(16)
      .padStart(2, '0')
  const node = (name, cls, parent) => {
    const el = document.createElement(name)
    el.className = cls
    parent.append(el)
    return el
  }
  const css = (el, style) => Object.assign(el.style, style)
  const root = node('nav', 'df-dock', host)
  root.setAttribute('aria-label', config.name)
  const bar = node('div', 'df-bar', root)
  const strip = node('div', 'df-strip', bar)
  const tip = node('div', 'df-tip', root)
  tip.hidden = true
  const arrow = node('span', 'df-arrow', tip)
  const title = node('span', 'df-label', tip)
  const p = l.position.toLowerCase(),
    custom = p === 'custom'
  const left = p.includes('left'),
    right = p.includes('right'),
    top = p.includes('top'),
    bottom = p.includes('bottom')
  const centerX = !left && !right,
    centerY = !top && !bottom
  const dir = vertical ? (left ? 1 : -1) : top ? 1 : -1
  const inline = l.mode === 'Inline'
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const controller = new AbortController()
  const on = (el, event, handler) => el.addEventListener(event, handler, { signal: controller.signal })
  const ease = { Ease: 'ease', Linear: 'linear', 'Ease out': 'ease-out', 'Ease in out': 'ease-in-out' }[
    a.easing
  ]
  const bg = color(s.color, s.opacity),
    other = color(s.secondary, s.opacity)
  const fills = {
    Solid: bg,
    Transparent: 'transparent',
    Linear: 'linear-gradient(' + s.angle + 'deg,' + bg + ',' + other + ')',
    Radial: 'radial-gradient(circle at 30% 20%,' + other + ',' + bg + ')',
    Frosted: 'linear-gradient(145deg,' + color('#ffffff', s.opacity * 0.23) + ',transparent 55%),' + bg,
    Noise: 'repeating-linear-gradient(37deg,#ffffff06 0 1px,transparent 1px 3px),' + bg,
    Image: 'center / cover no-repeat url("' + s.image + '")',
  }
  const margin = px(s.margin)
  css(root, {
    position: inline ? 'relative' : preview ? 'absolute' : l.mode.toLowerCase(),
    left: inline ? '' : custom ? l.x + '%' : left ? margin : right ? 'auto' : '50%',
    right: !inline && right ? margin : 'auto',
    top: inline ? '' : custom ? l.y + '%' : top ? margin : bottom ? 'auto' : '50%',
    bottom: !inline && bottom ? margin : 'auto',
    transform: inline
      ? 'none'
      : 'translate(' + (centerX ? '-50%' : '0') + ',' + (centerY ? '-50%' : '0') + ')',
    margin: inline ? margin + ' auto' : '0',
  })
  css(bar, {
    background: fills[s.type],
    border: 'solid ' + px(s.borderWidth) + ' ' + color(s.border, s.borderOpacity),
    borderRadius: px(s.radius),
    padding: px(s.padding),
    backdropFilter:
      s.glass || s.type === 'Frosted' ? 'blur(' + px(s.blur) + ') saturate(' + s.saturation + '%)' : 'none',
    boxShadow: config.shadows
      .map(
        (v) =>
          (v.inset ? 'inset ' : '') +
          [v.x, v.y, v.blur, v.spread].map(px).join(' ') +
          ' ' +
          color(v.color, v.opacity),
      )
      .join(','),
  })
  if (s.type === 'Image')
    bar.style.backgroundImage =
      'linear-gradient(' +
      color(s.color, 100 - s.opacity) +
      ',' +
      color(s.color, 100 - s.opacity) +
      '),url("' +
      s.image +
      '")'
  css(strip, {
    gap: px(s.gap),
    flexDirection: vertical ? 'column' : 'row',
    flexWrap: l.overflow === 'Wrap' ? 'wrap' : 'nowrap',
    overflow: l.overflow === 'Scroll' ? 'auto' : 'visible',
  })
  const entries = []
  let active = null,
    timer = 0,
    hide = 0,
    focused = null,
    pointer = null,
    frame = 0,
    disposed = false
  const border = t.border
  css(tip, {
    background: t.background,
    border: '1px solid ' + border,
    color: t.color,
    fontFamily: t.font === 'System' ? 'system-ui' : t.font,
    fontSize: px(t.size),
    borderRadius: px(t.radius),
    boxShadow: t.shadow ? '0 6px 24px #0004' : 'none',
  })
  css(arrow, { display: t.arrow ? 'block' : 'none', background: t.background, borderColor: border })
  function play(el, frames, duration, options = {}) {
    if (!reduced.matches && duration > 0) return el.animate(frames, { duration, easing: ease, ...options })
  }
  function setActive(entry) {
    active = entry
    for (const e of entries) {
      const selected = e === entry
      e.el.classList.toggle('df-active', selected)
      if (e.link) e.el.setAttribute('aria-current', selected ? 'page' : 'false')
      e.marker.style.opacity = selected ? String(i.opacity / 100) : '0'
      e.symbol.style.color = selected ? e.style.active : e.style.color
      e.pulse?.cancel()
      if (selected && a.active === 'Pulse')
        e.pulse = play(
          e.tile,
          [{ transform: 'scale(1)' }, { transform: 'scale(.89)' }, { transform: 'scale(1)' }],
          Math.max(a.duration * 4, 600),
          { iterations: Infinity },
        )
      e.tile.style.filter =
        selected && a.active === 'Glow' ? 'drop-shadow(0 0 10px ' + e.style.active + ')' : ''
      e.tile.style.translate =
        selected && a.active === 'Lift' ? (vertical ? px(dir * 6) + ' 0' : '0 ' + px(dir * 6)) : ''
    }
  }
  function showTip(entry) {
    clearTimeout(timer)
    tip.hidden = true
    if (!entry || !t.enabled) return
    timer = setTimeout(() => {
      const { el, item } = entry
      title.textContent = (item.tooltip || item.name) + (item.shortcut ? '  ·  ' + item.shortcut : '')
      tip.hidden = false
      const box = root.getBoundingClientRect(),
        r = entry.tile.getBoundingClientRect()
      const bounds = preview
        ? host.getBoundingClientRect()
        : { left: 0, top: 0, right: innerWidth, bottom: innerHeight }
      const scale = box.width / root.offsetWidth || 1
      const w = tip.offsetWidth * scale,
        h = tip.offsetHeight * scale,
        gap = (t.distance + 5) * scale
      let side =
        t.position === 'Auto'
          ? vertical
            ? dir > 0
              ? 'Right'
              : 'Left'
            : dir > 0
              ? 'Bottom'
              : 'Top'
          : t.position
      const room = {
        Top: r.top - bounds.top,
        Bottom: bounds.bottom - r.bottom,
        Left: r.left - bounds.left,
        Right: bounds.right - r.right,
      }
      const opposite = { Top: 'Bottom', Bottom: 'Top', Left: 'Right', Right: 'Left' }
      const need = (side === 'Top' || side === 'Bottom' ? h : w) + gap
      if (room[side] < need && room[opposite[side]] > room[side]) side = opposite[side]
      const x =
        side === 'Left' ? r.left - w - gap : side === 'Right' ? r.right + gap : r.left + (r.width - w) / 2
      const y =
        side === 'Top' ? r.top - h - gap : side === 'Bottom' ? r.bottom + gap : r.top + (r.height - h) / 2
      const limit = (v, min, max) => Math.max(min + 4, Math.min(max - 4, v))
      const tx = limit(x, bounds.left, bounds.right - w),
        ty = limit(y, bounds.top, bounds.bottom - h)
      css(tip, { left: px((tx - box.left) / scale), top: px((ty - box.top) / scale) })
      arrow.dataset.side = side
      arrow.style.left =
        side === 'Left'
          ? '100%'
          : side === 'Right'
            ? '0'
            : px(limit((r.left + r.width / 2 - tx) / scale, 6, tip.offsetWidth - 6))
      arrow.style.top =
        side === 'Top'
          ? '100%'
          : side === 'Bottom'
            ? '0'
            : px(limit((r.top + r.height / 2 - ty) / scale, 6, tip.offsetHeight - 6))
      if (t.animation !== 'None')
        play(
          tip,
          [
            {
              opacity: 0,
              transform:
                t.animation === 'Scale' ? 'scale(.85)' : t.animation === 'Slide' ? 'translateY(4px)' : 'none',
            },
            { opacity: 1, transform: 'none' },
          ],
          160,
        )
    }, t.delay)
  }
  function wake() {
    clearTimeout(hide)
    bar.style.translate = ''
    if (l.autoHide && !inline)
      hide = setTimeout(() => {
        if (root.matches(':hover,:focus-within')) return
        const bounds = preview
          ? host.getBoundingClientRect()
          : { left: 0, top: 0, right: innerWidth, bottom: innerHeight }
        const box = root.getBoundingClientRect()
        const scale = box.width / root.offsetWidth || 1
        const delta = vertical
          ? left
            ? bounds.left - box.right
            : bounds.right - box.left
          : top
            ? bounds.top - box.bottom
            : bounds.bottom - box.top
        const shift = px(delta / scale + dir * 10)
        bar.style.translate = vertical ? shift + ' 0' : '0 ' + shift
        showTip(null)
      }, l.hideDelay)
  }
  for (const item of config.items) {
    if (!item.visible) continue
    if (item.kind === 'Separator') {
      const sep = node('span', 'df-separator', strip)
      sep.setAttribute('role', 'separator')
      css(sep, {
        background: color(s.border, 55),
        width: vertical ? '60%' : '1px',
        height: vertical ? '1px' : '28px',
      })
      continue
    }
    const link = !item.disabled && ['Navigation link', 'External link', 'Custom image'].includes(item.kind)
    const el = node(link ? 'a' : 'button', 'df-item', strip)
    if (link && !preview) {
      el.href = item.url
      if (item.newTab) {
        el.target = '_blank'
        el.rel = 'noopener noreferrer'
      }
    } else if (link) {
      el.tabIndex = 0
      el.setAttribute('role', 'link')
    } else {
      el.type = 'button'
      el.disabled = item.disabled
    }
    el.setAttribute('aria-label', item.name)
    if (item.shortcut) el.setAttribute('aria-description', item.shortcut)
    const tile = node('span', 'df-tile', el)
    const marker = node('span', 'df-indicator', tile)
    const symbol = node('span', 'df-symbol', tile)
    const style = { ...config.icon, ...item.style }
    const effect = item.effect === 'Global' ? a.effect : item.effect
    css(tile, {
      background: color(style.background, style.fill),
      borderRadius: style.radius + '%',
      boxShadow: style.shadow ? '0 4px 10px ' + color('#000000', style.shadow) : 'none',
    })
    css(symbol, { opacity: style.opacity / 100, transform: 'rotate(' + style.rotation + 'deg)' })
    if (item.image) {
      const img = node('img', '', symbol)
      img.src = item.image
      img.alt = ''
    } else {
      symbol.innerHTML = Object.hasOwn(icons, item.icon) ? icons[item.icon] : icons.Home
      symbol.querySelector('svg')?.setAttribute('stroke-width', String(style.stroke))
    }
    if (item.badge) {
      const badge = node('span', 'df-badge', tile)
      badge.textContent = String(item.count)
    }
    const side =
      i.position === 'Auto'
        ? vertical
          ? dir > 0
            ? 'Left'
            : 'Right'
          : dir > 0
            ? 'Top'
            : 'Bottom'
        : i.position
    css(marker, {
      background: i.color,
      width: px(i.width),
      height: px(i.height),
      borderRadius: px(i.radius),
      transition: 'opacity ' + i.duration + 'ms',
      opacity: 0,
    })
    if (['Glow', 'Icon background', 'Border'].includes(i.style)) {
      css(marker, {
        inset: '0',
        width: '100%',
        height: '100%',
        borderRadius: 'inherit',
        background: i.style === 'Icon background' ? i.color : 'transparent',
        boxShadow:
          i.style === 'Glow'
            ? '0 0 18px ' + i.color
            : i.style === 'Border'
              ? 'inset 0 0 0 2px ' + i.color
              : 'none',
      })
    } else {
      const edge = side.toLowerCase()
      marker.style[edge] = i.style === 'Floating indicator' ? '-12px' : '-8px'
      const horizontal = side === 'Bottom' || side === 'Top'
      marker.style[horizontal ? 'left' : 'top'] = '50%'
      marker.style.transform = horizontal ? 'translateX(-50%)' : 'translateY(-50%)'
      if (i.style === 'Pill' || i.style === 'Underline')
        marker.style[horizontal ? 'width' : 'height'] = px(Math.max(i.width, 18))
      if (i.style === 'None') marker.hidden = true
    }
    const entry = { el, tile, marker, symbol, item, style, effect, link, size: 0, scale: 1, velocity: 0 }
    entries.push(entry)
    if (item.active) active = entry
    on(el, 'pointerenter', () => {
      if (!item.disabled) showTip(entry)
    })
    on(el, 'pointerleave', () => showTip(null))
    on(el, 'focus', () => {
      focused = entry
      showTip(entry)
      wake()
      draw()
    })
    on(el, 'blur', () => {
      focused = null
      showTip(null)
      wake()
      draw()
    })
    on(el, 'keydown', (event) => {
      if (event.key === 'Escape') showTip(null)
      if (event.key === 'Enter' && link && preview) el.click()
      const keys = vertical ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight']
      const enabled = entries.filter((e) => !e.item.disabled)
      const index = enabled.indexOf(entry)
      if (keys.includes(event.key)) {
        event.preventDefault()
        enabled[(index + (event.key === keys[0] ? -1 : 1) + enabled.length) % enabled.length]?.el.focus()
      }
    })
    on(el, 'click', (event) => {
      if (preview) event.preventDefault()
      setActive(entry)
      if (item.kind === 'Theme toggle') {
        const target = preview ? host : document.documentElement
        target.classList.toggle('dark')
        el.setAttribute('aria-pressed', String(target.classList.contains('dark')))
      }
      const click = { Press: 'scale(.86)', Bounce: 'translateY(-10px)', Spin: 'rotate(360deg)' }[a.click]
      if (click)
        play(
          symbol,
          [
            { transform: symbol.style.transform },
            { transform: click },
            { transform: symbol.style.transform },
          ],
          a.duration,
        )
      root.dispatchEvent(
        new CustomEvent('dock:select', {
          bubbles: true,
          detail: { id: item.id, name: item.name, kind: item.kind },
        }),
      )
      draw()
    })
  }
  setActive(active)
  function resize() {
    const width = preview ? host.clientWidth : innerWidth,
      height = preview ? host.clientHeight : innerHeight
    const space = Math.max(40, width - 2 * s.margin)
    const limit = Math.min(space, s.maxWidth)
    const span = vertical ? Math.max(40, height - 2 * s.margin) : limit
    const fixed = vertical ? s.height : s.width
    const available = Math.max(20, Math.min(span, fixed || span) - 2 * (s.padding + s.borderWidth))
    const desired = entries.map((e) => (width <= l.breakpoint ? l.mobileSize : e.style.size))
    const separators = strip.childElementCount - entries.length
    const total = desired.reduce((sum, n) => sum + n, 0) + separators
    const gap =
      l.overflow === 'Fit' ? Math.min(s.gap, available / (Math.max(1, strip.childElementCount) * 5)) : s.gap
    const fit =
      l.overflow === 'Fit'
        ? Math.min(1, (available - gap * Math.max(0, strip.childElementCount - 1)) / Math.max(total, 1))
        : 1
    css(bar, {
      width: s.width ? px(Math.min(s.width, limit)) : 'max-content',
      height: s.height ? px(Math.min(s.height, height)) : 'max-content',
      maxWidth: px(limit),
      maxHeight: px(Math.max(40, height - 2 * s.margin)),
    })
    css(strip, {
      maxWidth: px(limit - 2 * (s.padding + s.borderWidth)),
      maxHeight: px(height - 2 * (s.margin + s.padding + s.borderWidth)),
      gap: px(gap),
    })
    entries.forEach((e, j) => {
      e.size = Math.max(16, desired[j] * fit)
      css(e.el, { width: px(e.size), height: px(e.size) })
    })
    if (l.overflow === 'Fit') strip.style.overflow = total * fit < entries.length * 16 ? 'auto' : 'visible'
    draw()
  }
  function draw() {
    if (frame || disposed) return
    frame = requestAnimationFrame(() => {
      frame = 0
      const box = root.getBoundingClientRect()
      const scale = box.width / root.offsetWidth || 1
      const coords = entries.map((e) => {
        const r = e.el.getBoundingClientRect()
        return (vertical ? r.top + r.height / 2 : r.left + r.width / 2) / scale
      })
      const cursor = pointer ? pointer[axis] / scale : focused ? coords[entries.indexOf(focused)] : -Infinity
      let next = false
      const weights = entries.map((e, j) => {
        const dist = Math.abs(cursor - coords[j])
        const near = dist <= e.size / 2
        const weight =
          e.effect === 'Magnify' && dist <= a.influence ? Math.exp(-2 * (dist / a.radius) ** 2) : Number(near)
        return e.item.disabled ? 0 : weight
      })
      const sizes = entries.map((e, j) => {
        const w = weights[j],
          effect = e.effect
        const zoom =
          effect === 'Magnify' && w
            ? Math.min(a.max / e.size, Math.max(a.min / e.size, 1 + (a.strength / 100) * w))
            : ['Scale', 'Spring', 'Elastic', 'Bounce'].includes(effect)
              ? 1 + 0.22 * w
              : 1
        const target = reduced.matches ? 1 : zoom
        if (['Spring', 'Elastic'].includes(effect) && !reduced.matches) {
          const dt = 0.008
          for (let k = 0; k < 2; k++) {
            e.velocity +=
              (((target - e.scale) * a.stiffness -
                e.velocity * a.damping * (effect === 'Elastic' ? 0.6 : 1)) /
                a.mass) *
              dt
            e.scale = Math.max(0.7, Math.min(1.7, e.scale + e.velocity * dt))
          }
          if (Math.abs(e.scale - target) > 0.001 || Math.abs(e.velocity) > 0.01) next = true
          else {
            e.scale = target
            e.velocity = 0
          }
        } else e.scale = target
        return e.size * (e.scale - 1)
      })
      const space = vertical ? host.clientHeight : host.clientWidth
      const room = Math.max(0, (preview ? space : vertical ? innerHeight : innerWidth) -
        (vertical ? root.offsetHeight : root.offsetWidth) - Math.min(20, s.margin))
      const extra = sizes.reduce((sum, v) => sum + Math.max(0, v), 0)
      const factor = Math.min(1, room / (extra || 1))
      const anchoredStart = vertical ? top : left
      const anchoredEnd = vertical ? bottom : right
      let offset = -extra * factor * (anchoredStart ? 0 : anchoredEnd ? 1 : .5)
      entries.forEach((e, j) => {
        const w = weights[j],
          effect = e.effect
        const grow = Math.max(0, sizes[j]) * factor
        const move = offset + grow / 2
        offset += grow
        const lift = ['Lift', 'Magnify', 'Bounce', 'Spring', 'Elastic'].includes(effect)
          ? dir * a.elevation * w
          : 0
        const slide = effect === 'Slide' ? a.elevation * w : 0
        const angle = effect === 'Tilt' ? w * a.rotation : 0
        const speed = reduced.matches || ['Spring', 'Elastic'].includes(effect) ? 0 : a.duration
        e.tile.style.transition =
          'transform ' +
          speed +
          'ms ' +
          ease +
          ' ' +
          (speed ? a.delay : 0) +
          'ms, opacity ' +
          speed +
          'ms, filter ' +
          speed +
          'ms'
        e.tile.style.transform = reduced.matches
          ? 'none'
          : 'translate(' +
            px(vertical ? lift : move + slide) +
            ',' +
            px(vertical ? move + slide : lift) +
            ') scale(' +
            (sizes[j] < 0 ? e.scale : 1 + grow / e.size) +
            ') rotate(' +
            angle +
            'deg)'
        e.tile.style.opacity = effect === 'Fade' && !w && cursor !== -Infinity ? '.45' : '1'
        e.symbol.style.color = w ? e.style.hover : active === e ? e.style.active : e.style.color
        e.symbol.style.filter = effect === 'Glow' && w ? 'drop-shadow(0 0 7px currentColor)' : ''
      })
      if (next) draw()
    })
  }
  on(root, 'pointermove', (ev) => {
    pointer = { x: ev.clientX, y: ev.clientY }
    draw()
    wake()
  })
  on(root, 'pointerleave', () => {
    pointer = null
    showTip(null)
    draw()
    wake()
  })
  on(root, 'pointerdown', wake)
  on(reduced, 'change', draw)
  const observer = new ResizeObserver(resize)
  observer.observe(preview ? host : document.documentElement)
  resize()
  wake()
  function replay() {
    const start = {
      Fade: 'none',
      Slide: vertical ? 'translateX(' + px(-dir * 36) + ')' : 'translateY(' + px(-dir * 36) + ')',
      Scale: 'scale(.8)',
    }[a.entrance]
    if (start)
      play(
        bar,
        [
          { opacity: 0, transform: start },
          { opacity: 1, transform: 'none' },
        ],
        a.duration,
        { delay: a.delay, fill: 'backwards' },
      )
  }
  if (entrance) replay()
  return {
    replay,
    wake,
    destroy() {
      disposed = true
      clearTimeout(timer)
      clearTimeout(hide)
      cancelAnimationFrame(frame)
      observer.disconnect()
      controller.abort()
      root.remove()
    },
  }
}
