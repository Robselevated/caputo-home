// Date helpers for Planning. Days are local calendar dates kept as
// 'YYYY-MM-DD' strings (what a Postgres `date` column returns); never built
// with toISOString, which would shift the day in the evening west of UTC.

export function addDays(date, n) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  d.setDate(d.getDate() + n)
  return d
}

export function toDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

const format = (options) => (date) => date.toLocaleDateString('en-US', options)
export const shortDate = format({ month: 'short', day: 'numeric' }) // Dec 26
export const dayTitle = format({ weekday: 'long', month: 'short', day: 'numeric' }) // Saturday, Dec 26
const longDay = format({ weekday: 'long' })
const shortDay = format({ weekday: 'short' })

// Tonight, Tomorrow, then the day's name. A day that is neither and falls
// outside the coming week is still just its name; the date sits beside it.
export function nightName(date, today = new Date()) {
  const key = toDateKey(date)
  if (key === toDateKey(today)) return 'Tonight'
  if (key === toDateKey(addDays(today, 1))) return 'Tomorrow'
  return longDay(date)
}

// The seven nights of week `offset`, where week 0 starts today.
export function weekNights(offset = 0, today = new Date()) {
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, offset * 7 + i)
    return { date, key: toDateKey(date), name: shortDay(date), num: date.getDate(), label: nightName(date, today) }
  })
}

export function weekTitle(offset, nights) {
  if (offset === 0) return 'Our week'
  if (offset === 1) return 'Next week'
  if (offset === -1) return 'Last week'
  return shortDate(nights[0].date)
}

export const weekRange = (nights) => `${shortDate(nights[0].date)} to ${shortDate(nights[nights.length - 1].date)}`

// For the middle of a sentence: "Planned for tonight", "Planned for Monday".
export const inSentence = (label) => (label === 'Tonight' || label === 'Tomorrow' ? label.toLowerCase() : label)
