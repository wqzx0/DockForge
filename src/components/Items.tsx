import { useState } from 'react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Plus, GripVertical, Copy, Trash2, EyeOff, Star, Search, Minus } from 'lucide-react'
import { catalog, glyphs } from '../assets/icons'
import { useStudio, set, select, change, toggle } from '../stores/studio'
import { makeItem } from '../presets'
import { type Item, kinds, effects, safeUrl, uid } from '../types/config'
import { Section, Text, Pick, Toggle, Fields, Upload, Slider } from './Fields'
import { iconFields } from './Properties'

export function Glyph({ item }: { item: Item }) {
  const { doc } = useStudio()
  const style = { ...doc.dock.icon, ...item.style }
  return (
    <span
      className="glyph"
      style={{
        background: style.fill ? style.background : 'transparent',
        color: style.color,
        borderRadius: style.radius + '%',
      }}
    >
      {item.image ? (
        <img src={item.image} alt="" />
      ) : item.kind === 'Separator' ? (
        <Minus />
      ) : (
        <span dangerouslySetInnerHTML={{ __html: glyphs[item.icon] || glyphs.Home }} />
      )}
    </span>
  )
}
function Row({ item }: { item: Item }) {
  const { selected } = useStudio()
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: item.id,
  })
  return (
    <div
      ref={setNodeRef}
      className="item"
      data-selected={selected === item.id}
      style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 2 : 0 }}
    >
      <button className="drag" {...attributes} {...listeners} aria-label={'Reorder ' + item.name}>
        <GripVertical />
      </button>
      <button className="item-name" onClick={() => select(item.id)}>
        <Glyph item={item} />
        <span>{item.name}</span>
        {!item.visible && <EyeOff />}
        {item.active && <i />}
      </button>
    </div>
  )
}
export function Items() {
  const { doc, selected } = useStudio()
  const items = doc.dock.items
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  function add(separator = false) {
    const newItem = makeItem(separator ? 'Separator' : 'Home')
    if (separator) newItem.kind = 'Separator'
    else newItem.name = 'New item'
    const at = items.findIndex((i) => i.id === selected) + 1
    change({ items: [...items.slice(0, at), newItem, ...items.slice(at)] })
    select(newItem.id)
  }
  return (
    <>
      <div className="list-heading">
        Dock items <span>{items.length}</span>
      </div>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={({ active, over }) => {
          if (over && over.id !== active.id)
            change({
              items: arrayMove(
                items,
                items.findIndex((i) => i.id === active.id),
                items.findIndex((i) => i.id === over.id),
              ),
            })
        }}
      >
        <SortableContext items={items} strategy={verticalListSortingStrategy}>
          {items.map((i) => (
            <Row key={i.id} item={i} />
          ))}
        </SortableContext>
      </DndContext>
      <div className="actions">
        <button className="btn grow" disabled={items.length >= 64} onClick={() => add()}>
          <Plus />
          Add item
        </button>
        <button className="btn" title="Add separator" disabled={items.length >= 64} onClick={() => add(true)}>
          <Minus />
        </button>
      </div>
      <p>Drag to reorder. Press Space and use the arrow keys to move an item.</p>
    </>
  )
}
export function ItemEditor() {
  const { doc, selected } = useStudio()
  const items = doc.dock.items
  const item = items.find((i) => i.id === selected)
  if (!item) return <p>Add a dock item to edit its properties.</p>
  const changeItem = (patch: Partial<Item>) =>
    change({
      items: items.map((i) =>
        i.id === item.id ? { ...i, ...patch } : patch.active ? { ...i, active: false } : i,
      ),
    })
  const separator = item.kind === 'Separator'
  const link = ['External link', 'Navigation link', 'Custom image'].includes(item.kind)
  return (
    <>
      <div className="editor-item">
        <button className="item-name" onClick={() => set({ dialog: 'Icons' })} disabled={separator}>
          <Glyph item={item} />
          <span>{item.name}</span>
        </button>
        <button
          title="Duplicate item"
          disabled={items.length >= 64}
          onClick={() => {
            const copy = { ...item, id: uid(), active: false }
            const at = items.indexOf(item) + 1
            change({ items: [...items.slice(0, at), copy, ...items.slice(at)] })
            select(copy.id)
          }}
        >
          <Copy />
        </button>
        <button title="Delete item" onClick={() => change({ items: items.filter((i) => i.id !== item.id) })}>
          <Trash2 />
        </button>
      </div>
      <Section name="Item">
        <Text name="Name" value={item.name} onChange={(name) => changeItem({ name })} />
        <Pick
          name="Type"
          value={item.kind}
          choices={kinds}
          onChange={(v) => {
            if (v === 'Custom image' && !item.image) {
              set({ dialog: 'Images' })
              return
            }
            changeItem({ kind: v as Item['kind'], ...(v === 'Separator' ? { active: false } : {}) })
          }}
        />
        <Toggle name="Visible" value={item.visible} onChange={(visible) => changeItem({ visible })} />
        {!separator && (
          <>
            <button className="btn" onClick={() => set({ dialog: 'Icons' })}>
              <Search />
              Choose icon
            </button>
            {link && (
              <>
                <Text
                  name="Destination"
                  value={item.url}
                  valid={safeUrl}
                  max={2048}
                  onChange={(url) => changeItem({ url })}
                />
                <Toggle name="New tab" value={item.newTab} onChange={(newTab) => changeItem({ newTab })} />
              </>
            )}
            <Text
              name="Tooltip"
              value={item.tooltip}
              valid={() => true}
              onChange={(tooltip) => changeItem({ tooltip })}
            />
            <Text
              name="Shortcut label"
              value={item.shortcut}
              valid={() => true}
              onChange={(shortcut) => changeItem({ shortcut })}
            />
            <Toggle name="Active" value={item.active} onChange={(active) => changeItem({ active })} />
            <Toggle name="Disabled" value={item.disabled} onChange={(disabled) => changeItem({ disabled })} />
            <Toggle name="Badge" value={item.badge} onChange={(badge) => changeItem({ badge })} />
            {item.badge && (
              <Slider
                name="Count"
                min={0}
                max={9999}
                value={item.count}
                onChange={(count) => changeItem({ count })}
              />
            )}
          </>
        )}
      </Section>
      {!separator && (
        <Section name="Icon style" reset={() => changeItem({ style: {}, effect: 'Global' })}>
          <Pick
            name="Hover effect"
            choices={['Global', ...effects]}
            value={item.effect}
            onChange={(effect) => changeItem({ effect: effect as Item['effect'] })}
          />
          <Fields
            spec={iconFields}
            values={{ ...doc.dock.icon, ...item.style }}
            update={(k, v) => changeItem({ style: { ...item.style, [k]: v } })}
          />
        </Section>
      )}
      <Section name="Identifier" closed>
        <Text
          name="ID"
          value={item.id}
          max={60}
          valid={(v) => /^[\w-]+$/.test(v) && items.every((i) => i === item || i.id !== v)}
          onChange={(id) => {
            changeItem({ id })
            set({ selected: id })
          }}
        />
      </Section>
    </>
  )
}
export function Icons() {
  const { doc, selected, icons, dialog } = useStudio()
  const [query, search] = useState('')
  const [group, filter] = useState('All icons')
  const apply = (icon: string, image = '') => {
    change({
      items: doc.dock.items.map((i) =>
        i.id !== selected
          ? i
          : {
              ...i,
              icon,
              image,
              kind: image
                ? 'Custom image'
                : ['Separator', 'Custom image'].includes(i.kind)
                  ? 'Navigation link'
                  : i.kind,
            },
      ),
    })
    set({ dialog: '' })
  }
  return (
    <>
      <Upload name="Upload PNG, WebP or SVG" onChange={(image) => apply('Home', image)} />
      {dialog !== 'Images' && (
        <>
          <div className="actions">
            <input
              className="search grow"
              aria-label="Search icons"
              placeholder="Search icons"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            <Pick
              name="Category"
              value={group}
              choices={['All icons', 'Favorites', ...new Set(catalog.map((i) => i.group))]}
              onChange={filter}
            />
          </div>
          <div className="icons">
            {catalog
              .filter(
                (i) =>
                  i.name.toLowerCase().includes(query.toLowerCase()) &&
                  (group === 'All icons' ||
                    group === i.group ||
                    (group === 'Favorites' && icons.includes(i.name))),
              )
              .map((i) => (
                <div key={i.name}>
                  <button onClick={() => apply(i.name)}>
                    <span dangerouslySetInnerHTML={{ __html: i.svg }} />
                    {i.name}
                  </button>
                  <button
                    title={'Favorite ' + i.name}
                    aria-pressed={icons.includes(i.name)}
                    onClick={() => set({ icons: toggle(icons, i.name) })}
                  >
                    <Star />
                  </button>
                </div>
              ))}
          </div>
        </>
      )}
    </>
  )
}
