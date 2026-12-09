// Answers to the survey's questions, by where the people who gave them live.
// answers.json holds, per question and group of people, rows for zones,
// districts and wholes: [people, how bunched they are by interviewer, and by
// round, thousandths on each option, the same corrected - opinions only, a mean
// in thousandths and the same per person - numbers only; then, for opinions, the
// uncertainty of each corrected share and of its difference from the city's,
// in thousandths (sds of draws), and the share of the place one interviewer asked].
//
// Who asked matters more than where: between interviewers the answers differ
// several times as much as between districts. The corrected weights have the
// interviewer's part taken off (etl/trips.py), and margins allow for it.

// What the answers view starts with.
export const ASK0 = { q: 'tram', opts: null, group: 'all', level: 'd', km: 1, place: null, raw: false, flip: false, fade: false }

/** A row for a place, or null where too few were asked. */
export const rowAt = (q, group, level, key) => q.tab[group]?.[level]?.[key] || null

/** Share of those asked who chose any of the options. For questions with one
 *  answer that is a plain sum; with several it can pass 100%, so it is shown
 *  for one option at a time (see clampOpts). */
export function shareOf(row, opts, raw = false) {
  if (!row) return null
  const w = (!raw && row[4]) || row[3]
  return Math.max(0, Math.min(1, opts.reduce((a, o) => a + (w[o] || 0), 0) / 1000))
}

/** Numbers have a mean: what is shown when no option is picked. */
export const onMean = (q, opts) => !!q.number && !opts.length
/** What the mean is of, and how many decimals it bears. */
export const meanLabel = (q) => q.meanLabel || `średnia liczba ${q.unit}`
export const meanDigits = (q) => q.digits ?? 2
export const meanOf = (row) => (row?.[5] == null ? null : row[5] / 1000)
/** Per thousand people in those households. */
export const perPeopleOf = (row) => (row?.[6] == null ? null : row[6])
/** Options can all be taken off, on the way to others, or all put on: then the
 *  map says nothing, and the legend says so. */
export const isNone = (q, opts) => !q.number && !opts.length
export const isWhole = (q, opts) => !q.multi && opts.length === q.options.length
export const pickWarning = (q, opts) => (isNone(q, opts) ? '(!) nie wybrano żadnej odpowiedzi'
  : isWhole(q, opts) ? '(!) wybrano wszystkie odpowiedzi — wszędzie 100%' : null)
/** An option put on or taken off; of several answers the map shows one. */
export const togglePick = (q, opts, o) => (opts.includes(o) ? opts.filter((y) => y !== o)
  : q.multi ? [o] : [...opts, o].sort((s, t) => s - t))
/** What is shown of a row: a mean, or a share of the options. */
export const valueOf = (q, row, opts, raw) => (onMean(q, opts) ? meanOf(row) : isNone(q, opts) ? null : shareOf(row, opts, raw))

/** How alike answers are between interviewers, and between rounds. */
function rhoOf(q, opts) {
  if (!opts.length) return [0, 0]
  if (q.rhoGood && opts.length === q.good.length && opts.every((o) => q.good.includes(o))) return q.rhoGood
  return [0, 1].map((k) => Math.max(...opts.map((o) => q.rho[o][k])))
}

/**
 * 95% margin of a share: people asked by one interviewer, or on one round,
 * count for less than as many picked apart. Corrected shares have the
 * interviewer taken off, all but what he shares with the place.
 */
/** Whether the model of interviewers stands behind every option asked about. */
const modelled = (q, row, opts, raw) => !raw && !!row?.[7] && !!q.model && opts.every((o) => q.model.fitted[o])
const fromDraws = (sds, opts) => Math.min(1, 1.96 * Math.sqrt(opts.reduce((s, o) => s + (sds[o] / 1000) ** 2, 0)))

/** How far a place must be from its city to tell them apart: less than its
 *  own margin, as much of the uncertainty is the city's too. */
export function gapOf(q, row, opts, raw = false) {
  if (modelled(q, row, opts, raw) && row[8]?.some((x) => x > 0)) return fromDraws(row[8], opts)
  return marginOf(q, row, opts, raw)
}
/** Nearly all of a place was asked by one interviewer: it cannot be told from them. */
export const oneAsker = (row) => (row?.[9] ?? 0) >= 800

export function marginOf(q, row, opts, raw = false) {
  if (!row || row[0] < 2 || isNone(q, opts)) return null
  // the model's own: from draws of its effects
  if (modelled(q, row, opts, raw)) return fromDraws(row[7], opts)
  if (onMean(q, opts)) {
    const [byAsker, byRound] = q.rhoMean
    return 1.96 * q.sd * Math.sqrt((1 + byAsker * (row[1] - 1) + byRound * (row[2] - 1)) / row[0])
  }
  // the city's share: a place's own is extreme by chance as often as not
  const s = Math.min(0.95, Math.max(0.05, shareOf(rowAt(q, 'all', 'a', 'wro') || row, opts, true)))
  const [byAsker, byRound] = rhoOf(q, opts)
  const corrected = !raw && row[4]
  const deff = 1 + byRound * (row[2] - 1) + (corrected ? 0.25 : 1) * byAsker * (row[1] - 1)
  return Math.min(1, 1.96 * Math.sqrt((s * (1 - s) * deff) / row[0]))
}

/** The options a map of this question starts with. */
export const startOpts = (q) => (q.number ? [] : q.multi || !q.good.length ? [biggest(q)] : q.good)
function biggest(q) {
  const row = rowAt(q, 'all', 'a', 'wro')
  if (!row) return 0
  let best = 0
  // "nothing bothers me" and "other" say least about a place
  q.options.forEach((o, i) => {
    if (/^(nie odczuwam|inne)/.test(o)) return
    if (row[3][i] > row[3][best]) best = i
  })
  return best
}
/** Options can be added up where a person has one answer. */
export const clampOpts = (q, opts) => {
  const ok = opts.filter((o) => o < q.options.length)
  return q.multi ? ok.slice(0, 1) : ok
}

/** A question's name where its group is not beside it. */
export const fullName = (q) => (/^Co utrudnia/.test(q.group) ? `${q.group}: ${q.label.toLowerCase()}`
  : /^Gospodarstwo/.test(q.group) ? `Gospodarstwo domowe: ${q.label[0].toLowerCase()}${q.label.slice(1)}`
  : /^Oceny/.test(q.group) ? `Ocena komunikacji zbiorowej: ${q.label.toLowerCase()}` : q.label)

/** Every option's share in one place, for bars. */
export const optionShares = (q, row, raw) => q.options.map((label, i) => ({
  i, label, share: shareOf(row, [i], raw) ?? 0,
}))

/** Value per drawn place. */
export function valuesOf(q, group, opts, level, places, raw) {
  return places.map((p) => {
    const row = rowAt(q, group, level, p.i)
    return { p, row, n: row ? row[0] : 0, v: valueOf(q, row, opts, raw) }
  })
}

const KY = 111.32
const KX = KY * Math.cos((51.11 * Math.PI) / 180)

/**
 * The share as a surface: at every cell of a grid, the answers of the people
 * around it, nearer ones counting more (a normal curve of `km`). People are
 * placed at the middle of their zone. `n` is how many effectively speak there.
 */
export function surface(q, group, opts, zones, { km = 1, cols = 130, box, raw } = {}) {
  const pts = []
  for (const z of zones) {
    const row = rowAt(q, group, 'z', z.i)
    if (!row) continue
    pts.push({ x: z.c[1] * KX, y: z.c[0] * KY, n: row[0], w: row[0],
      k: valueOf(q, row, opts, raw) * row[0] })
  }
  const [s, west, n, east] = box
  const rows = Math.round((cols * (n - s) * KY) / ((east - west) * KX))
  const v = new Float32Array(cols * rows).fill(NaN)
  const m = new Float32Array(cols * rows)
  const cut = (3 * km) ** 2
  const h = 2 * km * km
  for (let r = 0; r < rows; r++) {
    const y = (n - ((r + 0.5) / rows) * (n - s)) * KY
    for (let c = 0; c < cols; c++) {
      const x = (west + ((c + 0.5) / cols) * (east - west)) * KX
      let a = 0
      let b = 0
      let ne = 0
      for (const p of pts) {
        const d = (p.x - x) ** 2 + (p.y - y) ** 2
        if (d > cut) continue
        const g = Math.exp(-d / h)
        a += g * p.k
        b += g * p.w
        ne += g * p.n
      }
      if (b > 0) { v[r * cols + c] = a / b; m[r * cols + c] = ne }
    }
  }
  return { v, n: m, cols, rows, box }
}

// ------------------------------------------------------------------ sentiment
// What it means when more people give an answer: 1 is good for them (or for a
// change they are asked about), -1 bad, 0 neither. Facts and reasons are
// neither: a car at home is not a verdict.
const LIKERT = [1, 1, 0, -1, -1, 0]
const ON_TIME = [1, 1, -1, -1, 0]
const SENTIMENT = {
  tram: LIKERT, bike: LIKERT,
  // limits on cars in the centre, as support for them
  cars: [1, 1, 1, -1, 0],
  k6: ON_TIME, k7: ON_TIME,
}
export function sentimentOf(q, o) {
  if (SENTIMENT[q.key]) return SENTIMENT[q.key][o] ?? 0
  // what makes getting around hard: anything, unless it is that nothing does
  if (/^u\d$/.test(q.key)) return /^nie odczuwam/.test(q.options[o]) ? 1 : /^inne/.test(q.options[o]) ? 0 : -1
  if (/^k\d/.test(q.key)) return LIKERT[o] ?? 0
  return 0
}
/** Of several answers together: what they share, or neither. */
export const sentiment = (q, opts) => {
  const s = new Set(opts.map((o) => sentimentOf(q, o)).filter(Boolean))
  return s.size === 1 ? [...s][0] : 0
}
/** Opinions on a change are for and against; the rest is better and worse. */
export const isOpinion = (q) => ['tram', 'bike', 'cars'].includes(q.key)
export function sentimentNote(q, opts, flip = false) {
  const s = sentiment(q, opts)
  const [hi, lo] = !s ? (onMean(q, opts) ? ['więcej', 'mniej'] : ['częściej', 'rzadziej'])
    : isOpinion(q) ? ['większe poparcie zmiany', 'mniejsze'] : ['lepiej', 'gorzej']
  const [g, r] = flip ? [lo, hi] : [hi, lo]
  return `zielony = ${g}, czerwony = ${r}; pięć równych przedziałów`
}

// From low to high, through grey at the city's own share. What is neither good
// nor bad is one hue, lighter or darker: two would read as a verdict.
const WORSE = [[214, 84, 28], [239, 163, 100]]
const BETTER = [[124, 201, 181], [31, 161, 135]]
const GREY = [120, 126, 138]
const DIV = {
  1: [...WORSE, GREY, ...BETTER],
  [-1]: [...[...BETTER].reverse(), GREY, ...[...WORSE].reverse()],
}
const PLAIN = [[24, 62, 110], [33, 98, 170], [52, 134, 218], [104, 178, 248], [178, 218, 255]]
const PLAIN_LIGHT = [...PLAIN].reverse()
/** The colour of an answer itself, in bars. */
export const SENT_COLOR = { 1: '#1fa187', [-1]: '#d6541c', 0: '#3f8bd0' }
const mix = (x, y, t) => x.map((v, i) => Math.round(v + (y[i] - v) * t))

// Five steps of one width over what the places show, red to green: from the
// worst to the best where an answer is good or bad, from the least to the most
// where it is neither; either can be turned round.
const GREEN_RED = [[215, 48, 31], [252, 141, 89], [254, 224, 139], [145, 207, 96], [26, 152, 80]]

/** Equal steps from the lowest to the highest value of the places that have
 *  enough answers, on whole percents (or the number's own digits). */
export function stepsOf(values, sent, { flip = false, share = true, digits = 2 } = {}) {
  const v = values.filter((x) => x != null && Number.isFinite(x))
  const unit = share ? 0.01 : 10 ** -digits
  let lo = v.length ? Math.floor(Math.min(...v) / unit + 1e-6) * unit : 0
  let hi = v.length ? Math.ceil(Math.max(...v) / unit - 1e-6) * unit : 5 * unit
  if (hi - lo < 5 * unit) hi = lo + 5 * unit
  // a share stays within 0–100%: a range that would pass 100% grows downwards
  if (share && hi > 1) { hi = 1; lo = Math.min(lo, 1 - 5 * unit) }
  if (share) lo = Math.max(0, lo)
  const step = (hi - lo) / 5
  const ramp = (sent < 0) !== flip ? [...GREEN_RED].reverse() : GREEN_RED
  const at = (x) => (step > 0 && Number.isFinite(x) ? Math.max(0, Math.min(4, Math.floor((x - lo) / step + 1e-9))) : 2)
  return { edges: [0, 1, 2, 3, 4, 5].map((i) => lo + i * step), ramp, color: (x) => ramp[at(x)] }
}

/** Colour of a share against the city's own; `span` is a whole half of it. On
 *  a dark ground light means more. */
export function diverging(v, mid, span, sent = -1, dark = true) {
  const ramp = DIV[sent] || (dark ? PLAIN : PLAIN_LIGHT)
  const t = Math.max(0, Math.min(1, (v - mid) / span / 2 + 0.5)) * (ramp.length - 1)
  const i = Math.min(ramp.length - 2, Math.floor(t))
  return mix(ramp[i], ramp[i + 1], t - i)
}
export const rgb = (c) => `rgb(${c.join(',')})`

/** How far places differ: the span that keeps the odd one from washing out
 *  the rest, weighted by how many answered. */
export function spanOf(vals, mid) {
  const d = vals.filter((x) => x.v != null && x.n >= 15).map((x) => Math.abs(x.v - mid)).sort((a, b) => a - b)
  if (!d.length) return 0.2
  return Math.max(0.05, d[Math.floor(0.9 * (d.length - 1))])
}

const pl = (x) => (x == null ? '' : String(Math.round(x * 100) / 100).replace('.', ','))
/** One row per place and option. */
export function answersTable(q, groups, group, places, level, raw) {
  const g = groups.find((x) => x.key === group)?.label
  return [
    ['obszar', 'grupa', 'odpowiedzi w próbie', ...(q.number ? [meanLabel(q), ...(q.per ? [q.per] : [])] : []), ...q.options.map((o) => `% ${o}`)],
    ...places.map((p) => [p, rowAt(q, group, level, p.i)]).filter(([, r]) => r)
      .map(([p, r]) => [p.name, g, r[0], ...(q.number ? [pl(meanOf(r)), ...(q.per ? [perPeopleOf(r)] : [])] : []), ...optionShares(q, r, raw).map((o) => Math.round(1000 * o.share) / 10)]),
  ]
}
