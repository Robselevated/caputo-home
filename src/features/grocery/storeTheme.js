// Store → tile and ink classes (docs/DESIGN_DIRECTION.md). Class strings are
// spelled out so Tailwind's scanner keeps them.
const THEMES = {
  pilgrims: { tile: 'bg-store-pilgrims-tile', ink: 'text-store-pilgrims-ink' },
  costco: { tile: 'bg-store-costco-tile', ink: 'text-store-costco-ink' },
  grocery: { tile: 'bg-store-grocery-tile', ink: 'text-store-grocery-ink' },
  other: { tile: 'bg-store-other-tile', ink: 'text-store-other-ink' },
}

export function storeLabel(store) {
  const s = typeof store === 'string' ? store.trim() : ''
  return s || 'Grocery Store'
}

function storeKey(store) {
  const s = storeLabel(store).toLowerCase()
  if (s === 'grocery store' || s === 'store') return 'grocery'
  if (s.startsWith('pilgr')) return 'pilgrims'
  if (s === 'costco') return 'costco'
  return 'other'
}

export function storeTheme(store) {
  return THEMES[storeKey(store)]
}
