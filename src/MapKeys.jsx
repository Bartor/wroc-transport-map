// What is being shown, over the legend and in its style.
import { Fragment, useState } from 'react'
import { isPhone } from '@bartor-net/ui-kit'

const CSS = `
.map-keys { position: absolute; left: 12px; bottom: 26px; z-index: 500; display: flex; flex-direction: column; gap: 8px; align-items: flex-start; pointer-events: none; max-height: calc(100% - 130px); }
.map-keys > * { pointer-events: auto; }
.map-keys .kit-map-legend { position: relative; left: auto; right: auto; top: auto; bottom: auto; }
.map-keys .showing { min-height: 0; overflow-y: auto; width: 280px; box-sizing: border-box; font-size: .76rem; color: var(--kit-soft); gap: .35rem; }
.map-keys .showing.closed { width: auto; }
.map-keys .showing .seg { display: inline-flex; flex-wrap: wrap; gap: 3px; }
.map-keys .showing .seg button { border: 1px solid var(--kit-line); background: none; color: var(--kit-soft); border-radius: 5px; padding: 0 6px; font: inherit; font-size: .7rem; line-height: 1.5; cursor: pointer; }
.map-keys .showing .seg button:hover { color: var(--kit-text); border-color: var(--kit-line-hover); }
.map-keys .showing .seg button.on { background: var(--kit-accent-dark); border-color: var(--kit-accent); color: var(--kit-accent-text); cursor: default; }
.map-keys .showing .title { display: flex; align-items: center; gap: .45rem; color: var(--kit-text); font-weight: 600; font-size: .82rem; }
.map-keys .showing .title i { width: 10px; height: 10px; border-radius: 50%; flex: none; }
.map-keys .showing dl { display: grid; grid-template-columns: auto 1fr; gap: .2rem .6rem; margin: 0; align-items: baseline; }
.map-keys .showing dt { color: var(--kit-dim); }
.map-keys .showing dd { margin: 0; color: var(--kit-text); overflow-wrap: anywhere; }
.map-keys .showing .pills { display: flex; flex-wrap: wrap; gap: 4px; }
.map-keys .showing .pill { display: inline-flex; align-items: center; gap: 5px; max-width: 100%; border: 1px solid var(--kit-accent); background: var(--kit-accent-dark);
  color: var(--kit-accent-text); border-radius: 999px; padding: 2px 4px 2px 9px; font: inherit; font-size: .72rem; cursor: pointer; text-align: left; }
.map-keys .showing .pill b { font-weight: 600; }
.map-keys .showing .pill .x { display: inline-grid; place-items: center; width: 15px; height: 15px; border-radius: 50%; background: var(--kit-accent); color: var(--kit-on-accent); font-size: .6rem; flex: none; }
.map-keys .showing .pill:hover { filter: brightness(1.15); }
.map-keys .showing .warn { color: var(--kit-warn); }
@media (max-width: 760px) {
  .map-keys { top: 10px; right: 10px; left: auto; bottom: auto; align-items: flex-end; max-height: 60%; }
  .map-keys .showing:not(.closed) { width: min(74vw, 280px); }
}
`

/** The corner of the map where it is said what is on it. */
export function MapKeys({ info, children }) {
  return (
    <div className="map-keys">
      <style>{CSS}</style>
      {info && <Showing info={info} />}
      {children}
    </div>
  )
}

function Showing({ info }) {
  const [open, setOpen] = useState(() => !isPhone())
  if (!open) {
    return <button type="button" className="kit-map-legend closed showing" onClick={() => setOpen(true)} aria-expanded="false">Wyświetlanie ▸</button>
  }
  const plain = info.rows.filter((r) => !r.clear)
  const picked = info.rows.filter((r) => r.clear)
  return (
    <div className="kit-map-legend showing" role="region" aria-label="Wyświetlanie">
      <div className="kit-legend-top">
        <span className="kit-legend-kicker">Wyświetlanie</span>
        <button type="button" className="kit-legend-fold" aria-expanded="true" onClick={() => setOpen(false)}>zwiń ▾</button>
      </div>
      <div className="title"><i style={{ background: info.color }} />{info.title}</div>
      <dl>
        {plain.map((r) => (
          <Fragment key={r.label}>
            <dt>{r.label}</dt>
            <dd>
              {r.choose ? (
                <span className="seg" role="group" aria-label={r.label}>
                  {r.choose.map((c) => (
                    <button key={c.key} type="button" className={c.on ? 'on' : undefined} aria-pressed={c.on}
                      onClick={() => !c.on && r.onPick(c.key)}>{c.label}</button>
                  ))}
                </span>
              ) : <>{r.warn && <span className="warn">(!) </span>}{r.value}{r.note && <span className="warn"> — {r.note}</span>}</>}
            </dd>
          </Fragment>
        ))}
      </dl>
      {picked.length > 0 && (
        <>
          <span className="kit-legend-kicker">Wybrane — naciśnij, aby usunąć</span>
          <div className="pills">
            {picked.map((r) => (
              <button key={r.label} type="button" className="pill" onClick={r.clear} title={`Usuń: ${r.label}`}>
                <span>{r.label}: <b>{r.value}</b>{r.warn ? ' (!)' : ''}</span><span className="x" aria-hidden="true">✕</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
