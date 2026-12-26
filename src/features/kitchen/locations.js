// The kitchen's four places, their names, and which one was open last.
export const LOCATIONS = ['fridge', 'freezer', 'pantry', 'home_goods']
export const LOCATION_LABELS = { fridge: 'Fridge', freezer: 'Freezer', pantry: 'Pantry', home_goods: 'Home goods' }
// "in the fridge", but "in home goods".
export const inPlace = (location) => `${location === 'home_goods' ? '' : 'the '}${(LOCATION_LABELS[location] ?? location).toLowerCase()}`
export const KITCHEN_LAST_KEY = 'kitchen:last'

export const isLocation = (loc) => LOCATIONS.includes(loc)

export function readLastLocation() {
  try {
    const v = localStorage.getItem(KITCHEN_LAST_KEY)
    return isLocation(v) ? v : 'fridge'
  } catch {
    return 'fridge'
  }
}

export function writeLastLocation(location) {
  if (!isLocation(location)) return
  try { localStorage.setItem(KITCHEN_LAST_KEY, location) } catch { /* storage unavailable */ }
}
