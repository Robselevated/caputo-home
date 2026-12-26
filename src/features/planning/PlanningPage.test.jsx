import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, act, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 'u1' }, profile: { household_id: 'hh' } }) }))
vi.mock('../../lib/supabase', async () => {
  const { createFakeSupabase } = await import('../../test/fakeSupabase')
  return { supabase: createFakeSupabase() }
})

import { supabase } from '../../lib/supabase'
import { createWrapper } from '../../test/queryWrapper'
import { ToastProvider } from '../../components/ui/Toast'
import PlanningPage from './PlanningPage'
import { addDays, shortDate, toDateKey } from '../../lib/week'

const picks = [
  { id: 'p1', household_id: 'hh', recipe_id: 'r1', name: 'Chili', notes: 'Slow cooker', image_url: null, section: "Rob's Picks", created_at: '2026-10-01T00:00:00Z' },
  { id: 'p2', household_id: 'hh', recipe_id: null, name: 'Soup', notes: null, image_url: null, section: "Cheyene's Picks", created_at: '2026-10-02T00:00:00Z' },
]
const recipes = [
  { id: 'r1', household_id: 'hh', name: 'Chili', description: 'Slow cooker', image_url: null, tags: ['dinner'], created_at: '2026-09-01T00:00:00Z' },
  { id: 'r2', household_id: 'hh', name: 'Tacos', description: null, image_url: null, tags: [], created_at: '2026-09-02T00:00:00Z' },
]

function renderPage() {
  const { wrapper: QueryWrapper } = createWrapper()
  const wrapper = ({ children }) => (
    <QueryWrapper><ToastProvider><MemoryRouter initialEntries={['/planning']}>{children}</MemoryRouter></ToastProvider></QueryWrapper>
  )
  return render(<PlanningPage />, { wrapper })
}

describe('PlanningPage', () => {
  beforeEach(() => {
    supabase.reset()
    supabase.setResult('meal_picks', 'select', { data: picks, error: null })
    supabase.setResult('recipes', 'select', { data: recipes, error: null })
    supabase.setResult('meal_picks', 'insert', (record) => {
      const row = record.chain.find(([m]) => m === 'insert')[1]
      return { data: { ...row, created_at: '2026-10-03T00:00:00Z' }, error: null }
    })
    supabase.setResult('meal_picks', 'delete', { data: null, error: null })
  })

  it('shows the week, then each person\'s waiting picks', async () => {
    renderPage()
    expect(await screen.findByRole('heading', { level: 1, name: 'Our week' })).toBeInTheDocument()
    const rob = await screen.findByRole('region', { name: "Rob's Picks" })
    const cheyene = screen.getByRole('region', { name: "Cheyene's Picks" })
    expect(within(rob).getByText('Chili')).toBeInTheDocument()
    expect(within(rob).getByText('Slow cooker')).toBeInTheDocument()
    expect(within(cheyene).getByText('Soup')).toBeInTheDocument()
    expect(within(cheyene).getByText('Quick idea')).toBeInTheDocument()
  })

  it('the add row opens the sheet for that section and picking a recipe inserts it there', async () => {
    renderPage()
    await screen.findByText('Chili')
    fireEvent.click(screen.getByRole('button', { name: "Add a pick to Cheyene's Picks" }))
    const dialog = await screen.findByRole('dialog', { name: 'Add a pick' })
    fireEvent.change(within(dialog).getByRole('searchbox', { name: 'Search recipes' }), { target: { value: 'tac' } })
    expect(within(dialog).queryByText('Chili')).not.toBeInTheDocument()
    await act(async () => { fireEvent.click(within(dialog).getByRole('button', { name: 'Add Tacos' })) })
    const inserts = supabase.callsFor('meal_picks', 'insert')
    expect(inserts).toHaveLength(1)
    const sent = inserts[0].chain.find(([m]) => m === 'insert')[1]
    expect(sent).toMatchObject({ recipe_id: 'r2', name: 'Tacos', section: "Cheyene's Picks", household_id: 'hh', user_id: 'u1' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(await screen.findByText('Tacos')).toBeInTheDocument()
  })

  it('a quick idea adds a pick without a recipe', async () => {
    renderPage()
    await screen.findByText('Chili')
    fireEvent.click(screen.getByRole('button', { name: 'Add a pick' }))
    const dialog = await screen.findByRole('dialog', { name: 'Add a pick' })
    fireEvent.click(within(dialog).getByRole('tab', { name: 'Quick idea' }))
    fireEvent.change(within(dialog).getByLabelText('Name'), { target: { value: 'Taco Tuesday' } })
    fireEvent.change(within(dialog).getByLabelText('Notes'), { target: { value: 'use leftover chicken' } })
    await act(async () => { fireEvent.click(within(dialog).getByRole('button', { name: "Add to Rob's Picks" })) })
    const sent = supabase.callsFor('meal_picks', 'insert')[0].chain.find(([m]) => m === 'insert')[1]
    expect(sent).toMatchObject({ recipe_id: null, name: 'Taco Tuesday', notes: 'use leftover chicken', section: "Rob's Picks" })
  })

  it('a quick idea that fails to save keeps the sheet open with the typed text', async () => {
    supabase.setResult('meal_picks', 'insert', { data: null, error: { message: 'offline' } })
    renderPage()
    await screen.findByText('Chili')
    fireEvent.click(screen.getByRole('button', { name: 'Add a pick' }))
    const dialog = await screen.findByRole('dialog', { name: 'Add a pick' })
    fireEvent.click(within(dialog).getByRole('tab', { name: 'Quick idea' }))
    fireEvent.change(within(dialog).getByLabelText('Name'), { target: { value: 'Taco Tuesday' } })
    await act(async () => { fireEvent.click(within(dialog).getByRole('button', { name: "Add to Rob's Picks" })) })
    const still = screen.getByRole('dialog', { name: 'Add a pick' })
    expect(within(still).getByLabelText('Name')).toHaveValue('Taco Tuesday')
  })

  it('removing a pick hides it behind an undo toast without deleting yet', async () => {
    renderPage()
    await screen.findByText('Soup')
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Remove Soup' })) })
    expect(screen.queryByText('Soup')).not.toBeInTheDocument()
    const status = screen.getByText('Soup removed from the plan').closest('[role="status"]')
    expect(within(status).getByRole('button', { name: 'Undo' })).toBeInTheDocument()
    expect(supabase.callsFor('meal_picks', 'delete')).toHaveLength(0)
  })

  describe('week plan', () => {
    const todayKey = toDateKey(new Date())
    const first = addDays(new Date(), 0)
    const label = (d) => `${d.toLocaleDateString('en-US', { weekday: 'short' })} ${shortDate(d)}`
    const echoUpdate = (record) => {
      const changes = record.chain.find(([m]) => m === 'update')[1]
      const id = record.chain.find(([m, col]) => m === 'eq' && col === 'id')[2]
      return { data: { ...picks.find(p => p.id === id), ...changes }, error: null }
    }

    it('shows seven nights starting today, and arrows move a week at a time', async () => {
      renderPage()
      const week = await screen.findByRole('region', { name: 'Week plan' })
      expect(within(week).getAllByRole('button', { name: /^Plan a meal for / })).toHaveLength(7)
      expect(within(week).getByRole('button', { name: `Plan a meal for ${label(first)}` })).toBeInTheDocument()
      fireEvent.click(within(week).getByRole('button', { name: 'Next week' }))
      expect(screen.getByRole('heading', { level: 1, name: 'Next week' })).toBeInTheDocument()
      expect(within(week).getByRole('button', { name: `Plan a meal for ${label(addDays(first, 7))}` })).toBeInTheDocument()
    })

    it('tapping an empty day and choosing a pick moves it off the list onto that day', async () => {
      supabase.setResult('meal_picks', 'update', echoUpdate)
      renderPage()
      const week = await screen.findByRole('region', { name: 'Week plan' })
      fireEvent.click(within(week).getByRole('button', { name: `Plan a meal for ${label(first)}` }))
      const dialog = await screen.findByRole('dialog')
      await act(async () => { fireEvent.click(within(dialog).getByRole('button', { name: 'Plan Soup' })) })
      const update = supabase.callsFor('meal_picks', 'update')[0]
      expect(update.chain.find(([m]) => m === 'update')[1]).toEqual({ planned_for: toDateKey(first) })
      expect(within(week).getByRole('button', { name: `${label(first)}: Soup, Chey cooking` })).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Remove Soup' })).not.toBeInTheDocument()
    })

    it('a planned day offers Back to picks, which returns it to its list', async () => {
      supabase.setResult('meal_picks', 'select', { data: [{ ...picks[0], planned_for: todayKey }, picks[1]], error: null })
      supabase.setResult('meal_picks', 'update', echoUpdate)
      renderPage()
      const week = await screen.findByRole('region', { name: 'Week plan' })
      const today = new Date()
      fireEvent.click(within(week).getByRole('button', { name: `${label(today)}: Chili, Rob cooking` }))
      const dialog = await screen.findByRole('dialog')
      expect(within(dialog).getByText('Rob is cooking')).toBeInTheDocument()
      expect(screen.getByText('1 of 7 nights planned')).toBeInTheDocument()
      await act(async () => { fireEvent.click(within(dialog).getByRole('button', { name: "Back to Rob's Picks" })) })
      expect(supabase.callsFor('meal_picks', 'update')[0].chain.find(([m]) => m === 'update')[1]).toEqual({ planned_for: null })
      expect(screen.getByRole('button', { name: 'Remove Chili' })).toBeInTheDocument()
    })

    describe('shopping for a planned night', () => {
      beforeEach(() => {
        supabase.setResult('meal_picks', 'select', { data: [{ ...picks[0], planned_for: todayKey }], error: null })
        supabase.setResult('recipe_ingredients', 'select', { data: [
          { id: 'i1', recipe_id: 'r1', name: 'Ground beef', qty: 1, unit: 'lbs', qty_text: '1' },
          { id: 'i2', recipe_id: 'r1', name: 'Kidney beans', qty: 2, unit: 'cans', qty_text: '2' },
          { id: 'i3', recipe_id: 'r1', name: 'Cumin', qty: 1, unit: 'tsp', qty_text: '1' },
        ], error: null })
        supabase.setResult('inventory_items', 'select', { data: [{ id: 'v1', name: 'Ground beef', qty: 2, unit: 'lbs', location: 'freezer' }], error: null })
        supabase.setResult('grocery_items', 'select', { data: [], error: null })
        supabase.setResult('grocery_items', 'insert', { data: null, error: null })
      })
      const inserted = () => supabase.callsFor('grocery_items', 'insert')[0].chain.find(([m]) => m === 'insert')[1]

      it('puts what the kitchen is missing on the grocery list', async () => {
        renderPage()
        const button = await screen.findByRole('button', { name: 'Add 2 to list' })
        expect(screen.getByText('1 of 3')).toBeInTheDocument()
        await act(async () => { fireEvent.click(button) })
        expect(inserted().map(i => i.name)).toEqual(['Kidney beans', 'Cumin'])
        expect(inserted()[0]).toMatchObject({ notes: 'For: Chili', household_id: 'hh' })
        expect(await screen.findByText('Added 2 items to the grocery list')).toBeInTheDocument()
      })

      it('leaves out what is on the list already', async () => {
        supabase.setResult('grocery_items', 'select', { data: [{ id: 'g1', household_id: 'hh', name: 'Kidney beans', qty: 1, checked: false, created_at: '2026-10-01T00:00:00Z' }], error: null })
        renderPage()
        const button = await screen.findByRole('button', { name: 'Add 1 to list' })
        await act(async () => { fireEvent.click(button) })
        expect(inserted().map(i => i.name)).toEqual(['Cumin'])
      })
    })

    it('Plan gives a waiting pick a night and changes who cooks', async () => {
      supabase.setResult('meal_picks', 'update', echoUpdate)
      renderPage()
      fireEvent.click(await screen.findByRole('button', { name: 'Pick a night for Soup' }))
      const dialog = await screen.findByRole('dialog', { name: 'Pick a night' })
      fireEvent.click(within(dialog).getByRole('button', { name: 'Rob' }))
      await act(async () => { fireEvent.click(within(dialog).getByRole('button', { name: /^Tomorrow/ })) })
      const change = supabase.callsFor('meal_picks', 'update')[0].chain.find(([m]) => m === 'update')[1]
      expect(change).toEqual({ planned_for: toDateKey(addDays(new Date(), 1)), section: "Rob's Picks" })
      expect(await screen.findByText('Soup planned for tomorrow')).toBeInTheDocument()
    })

    it('planning over a taken night sends the old meal back to its list', async () => {
      supabase.setResult('meal_picks', 'select', { data: [{ ...picks[0], planned_for: todayKey }, picks[1]], error: null })
      supabase.setResult('meal_picks', 'update', echoUpdate)
      renderPage()
      fireEvent.click(await screen.findByRole('button', { name: 'Pick a night for Soup' }))
      const dialog = await screen.findByRole('dialog', { name: 'Pick a night' })
      const tonight = within(dialog).getByRole('button', { name: /^Tonight/ })
      expect(tonight).toHaveTextContent("Chili goes back to Rob's Picks")
      await act(async () => { fireEvent.click(tonight) })
      const week = screen.getByRole('region', { name: 'Week plan' })
      expect(within(week).getByRole('button', { name: `${label(new Date())}: Soup, Chey cooking` })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Remove Chili' })).toBeInTheDocument()
    })

    it('Something else adds a quick idea straight onto the day', async () => {
      renderPage()
      const week = await screen.findByRole('region', { name: 'Week plan' })
      fireEvent.click(within(week).getByRole('button', { name: `Plan a meal for ${label(addDays(first, 4))}` }))
      fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Something else' }))
      const dialog = await screen.findByRole('dialog', { name: /^Plan / })
      fireEvent.click(within(dialog).getByRole('tab', { name: 'Quick idea' }))
      fireEvent.change(within(dialog).getByLabelText('Name'), { target: { value: 'Date night' } })
      await act(async () => { fireEvent.click(within(dialog).getByRole('button', { name: 'Plan it' })) })
      const sent = supabase.callsFor('meal_picks', 'insert')[0].chain.find(([m]) => m === 'insert')[1]
      expect(sent).toMatchObject({ name: 'Date night', section: "Rob's Picks", planned_for: toDateKey(addDays(first, 4)) })
    })
  })
})
