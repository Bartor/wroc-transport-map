// What goes into a picture: the parts of a panel can be left out of it, and
// the choice is kept for the next one.
import { useState } from 'react'
import { Chips, Hint } from '@bartor-net/ui-kit'

/** The parts on, and the groups on where a picture has them. */
export function useCardParts(name, parts, groups = []) {
  const [state, setState] = useState(() => {
    try {
      const v = JSON.parse(localStorage.getItem(`card-${name}`))
      if (v && Array.isArray(v.parts)) return { parts: v.parts, groups: v.groups || groups }
    } catch { /* storage can be off */ }
    return { parts, groups }
  })
  const save = (next) => {
    setState(next)
    try { localStorage.setItem(`card-${name}`, JSON.stringify(next)) } catch { /* storage can be off */ }
  }
  const flip = (list, k) => (list.includes(k) ? list.filter((x) => x !== k) : [...list, k])
  return {
    parts: new Set(state.parts), groups: new Set(state.groups),
    togglePart: (k) => save({ ...state, parts: flip(state.parts, k) }),
    toggleGroup: (k) => save({ ...state, groups: flip(state.groups, k) }),
  }
}

/** The panel's picture buttons, and one more that opens what the picture holds. */
export function CardParts({ card, items, groups, children }) {
  const [open, setOpen] = useState(false)
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', columnGap: '.4rem' }}>
      {children}
      <button type="button" className="kit-share-btn" aria-expanded={open} onClick={() => setOpen(!open)}
        style={{ marginTop: '.55rem' }}>Co na obrazie {open ? '▴' : '▾'}</button>
      {open && (
        <div style={{ flexBasis: '100%', marginTop: 8, fontSize: 12 }}>
          <Chips tight small label="Części obrazu" onPick={card.togglePart}
            items={items.map((i) => ({ key: i.key, label: i.label, on: card.parts.has(i.key) }))} />
          {groups && card.parts.has('groups') && (
            <>
              <Hint>Grupy na obrazie:</Hint>
              <Chips tight small label="Grupy na obrazie" onPick={card.toggleGroup}
                items={groups.map((g) => ({ key: g.key, label: g.label, on: card.groups.has(g.key) }))} />
            </>
          )}
        </div>
      )}
    </div>
  )
}
