import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 'u1' }, profile: { household_id: 'hh' } }) }))
vi.mock('../../lib/supabase', async () => {
  const { createFakeSupabase } = await import('../../test/fakeSupabase')
  return { supabase: createFakeSupabase() }
})
vi.mock('../../lib/authFetch', () => ({ authFetch: vi.fn() }))
const reimportRecipe = vi.fn()
vi.mock('../../hooks/useRecipes', async (orig) => {
  const actual = await orig()
  return { ...actual, useRecipes: (hid) => ({ ...actual.useRecipes(hid), reimportRecipe }) }
})

import { supabase } from '../../lib/supabase'
import { createWrapper } from '../../test/queryWrapper'
import { ToastProvider } from '../../components/ui/Toast'
import { keys } from '../../queries/keys'
import CookbookPage from './CookbookPage'

const tacos = { id: 'r1', household_id: 'hh', name: 'Tacos', image_url: null, tags: [], source_url: 'https://x/tacos', created_at: '2026-01-02T00:00:00Z' }
const soup = { id: 'r2', household_id: 'hh', name: 'Soup', image_url: null, tags: [], source_url: 'https://x/soup', created_at: '2026-01-01T00:00:00Z' }

function renderPage() {
  const { wrapper: QueryWrapper, qc } = createWrapper()
  qc.setQueryData(keys.recipes('hh'), [tacos, soup])
  const wrapper = ({ children }) => (
    <QueryWrapper><ToastProvider><MemoryRouter initialEntries={['/cookbook']}>{children}</MemoryRouter></ToastProvider></QueryWrapper>
  )
  return render(<CookbookPage />, { wrapper })
}

describe('CookbookPage bulk fill', () => {
  beforeEach(() => {
    supabase.reset()
    reimportRecipe.mockReset()
    supabase.setResult('recipes', 'select', { data: [tacos, soup], error: null })
    supabase.setResult('recipe_ingredients', 'select', { data: [], error: null })
    supabase.setResult('inventory_items', 'select', { data: [], error: null })
  })

  it('counts failures instead of claiming every recipe was read', async () => {
    reimportRecipe.mockImplementation(async (id) => (id === 'r2' ? { error: 'Could not read that page' } : { data: true }))
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: /Fill in 2 recipes missing details/ }))
    await act(async () => { fireEvent.click(await screen.findByRole('button', { name: 'Fill them in' })) })
    expect(reimportRecipe).toHaveBeenCalledTimes(2)
    expect(await screen.findByText(/Checked 1 recipe\. 1 recipe could not be read: Soup/)).toBeInTheDocument()
    expect(screen.queryByText('Checked 2 recipes for missing details')).not.toBeInTheDocument()
  })

  it('says so when none failed, and never asks for a full replace', async () => {
    reimportRecipe.mockResolvedValue({ data: true })
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: /Fill in 2 recipes missing details/ }))
    await act(async () => { fireEvent.click(await screen.findByRole('button', { name: 'Fill them in' })) })
    expect(await screen.findByText('Checked 2 recipes for missing details')).toBeInTheDocument()
    for (const call of reimportRecipe.mock.calls) expect(call[2]).toEqual({ fillOnly: true })
  })

  it('stops at the hourly limit instead of failing the rest', async () => {
    reimportRecipe.mockResolvedValue({ error: 'limit', rateLimited: true })
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: /Fill in 2 recipes/ }))
    await act(async () => { fireEvent.click(await screen.findByRole('button', { name: 'Fill them in' })) })
    expect(reimportRecipe).toHaveBeenCalledTimes(1)
    expect(await screen.findByText(/Checked 0 of 2 recipes/)).toBeInTheDocument()
  })
})
