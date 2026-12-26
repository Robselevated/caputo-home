import { getDefaultLocation, DEFAULT_UNITS } from './constants'
import { normalizeName } from './normalizeName'

// Where a bought grocery item lands in the kitchen, and with what unit. An item
// the kitchen already has goes where it is kept now, so a fix made by hand
// sticks; if it is kept in two places, the usual one wins.
export function checkOffParams(item, inventory = []) {
  const usual = getDefaultLocation(item?.name)
  const k = normalizeName(item?.name)
  const kept = k ? (inventory ?? []).filter(i => normalizeName(i.name) === k) : []
  const row = kept.find(i => i.location === usual.location) ?? kept[0]
  const location = row?.location ?? usual.location
  const category = row?.category ?? usual.category
  const unit = item?.unit || DEFAULT_UNITS[location]?.[category] || 'count'
  return { location, category, unit }
}

function escapeLike(s) {
  return String(s).replace(/[\\%_]/g, '\\$&')
}

// Check an item off the grocery list: one transactional RPC
// (recently_bought + item_history + inventory merge + delete). If the function
// is not deployed yet (PGRST202) fall back to the legacy multi-request path so a
// client deploy that races the SQL still works.
export async function checkOffGroceryItem(client, { item, householdId, userId, place }) {
  const { location, category, unit } = place ?? checkOffParams(item)

  const { data, error } = await client.rpc('check_off_grocery_item', {
    p_item_id: item.id,
    p_location: location,
    p_category: category,
    p_unit: unit,
  })

  if (!error) return { error: null, via: 'rpc', result: data }
  if (error.code !== 'PGRST202') return { error, via: 'rpc' }

  return legacyCheckOff(client, { item, householdId, userId, location, category, unit })
}

async function legacyCheckOff(client, { item, householdId, userId, location, category, unit }) {
  const { error: insertError } = await client.from('recently_bought').insert({
    household_id: householdId,
    name: item.name,
    qty: item.qty,
    unit: item.unit,
    store: item.store,
    notes: item.notes,
    bought_by: userId,
  })
  if (insertError) return { error: insertError, via: 'legacy' }

  await client.from('item_history').upsert(
    { household_id: householdId, name: item.name },
    { onConflict: 'household_id,name' }
  )

  const addQty = item.qty || 1
  const { data: existing } = await client
    .from('inventory_items')
    .select('id, qty')
    .eq('household_id', householdId)
    .eq('location', location)
    .ilike('name', escapeLike(item.name))
    .limit(1)
    .maybeSingle()

  if (existing) {
    await client.from('inventory_items').update({
      qty: (existing.qty || 0) + addQty,
      updated_by: userId,
    }).eq('id', existing.id)
  } else {
    await client.from('inventory_items').insert({
      household_id: householdId,
      name: item.name,
      qty: addQty,
      unit,
      location,
      category,
      updated_by: userId,
    })
  }

  const { error: deleteError } = await client.from('grocery_items').delete().eq('id', item.id)
  return { error: deleteError ?? null, via: 'legacy' }
}
