import { describe, it, expect } from 'vitest'
import { addDays, dayTitle, nightName, toDateKey, weekNights, weekRange, weekTitle } from './week'

describe('week helpers', () => {
  const today = new Date(2026, 11, 26, 23, 30)

  it('toDateKey uses the local date even late in the evening', () => {
    expect(toDateKey(today)).toBe('2026-12-26')
  })

  it('addDays crosses months and the DST change cleanly', () => {
    expect(toDateKey(addDays(new Date(2026, 9, 30), 3))).toBe('2026-11-02')
    expect(toDateKey(addDays(new Date(2026, 10, 1), 1))).toBe('2026-11-02')
  })

  it('week 0 is seven nights starting today, and other weeks follow on without gaps', () => {
    const nights = weekNights(0, today)
    expect(nights.map(n => n.name)).toEqual(['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'])
    expect(nights.map(n => n.label).slice(0, 3)).toEqual(['Tonight', 'Tomorrow', 'Monday'])
    expect(nights[6].key).toBe('2027-01-01')
    expect(weekNights(1, today)[0].key).toBe('2027-01-02')
    expect(weekNights(-1, today)[6].key).toBe('2026-12-25')
  })

  it('names the night, the week and its range', () => {
    expect(nightName(new Date(2026, 11, 30), today)).toBe('Wednesday')
    expect(dayTitle(today)).toBe('Saturday, Dec 26')
    expect(weekRange(weekNights(0, today))).toBe('Dec 26 to Jan 1')
    expect([0, 1, -1, 2].map(o => weekTitle(o, weekNights(o, today)))).toEqual(['Our week', 'Next week', 'Last week', 'Jan 9'])
  })
})
