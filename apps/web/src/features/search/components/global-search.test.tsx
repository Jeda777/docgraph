import type { SearchOutput } from '@docgraph/common/schemas'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '@/lib/api/api'
import { useSearchStore } from '@/lib/stores'
import { GlobalSearch } from './global-search'
// Loaded up front, so the lazy import in GlobalSearch does not eat into the query timeouts.
import './search-dialog'

const shop = { id: 'p1', name: 'Shop', isArchived: false }
const orders = {
  id: 'i1',
  name: 'Shop orders',
  type: 'FLOWCHART' as const,
  projectId: 'p1',
  projectName: 'Shop',
  isArchived: true,
}

const CurrentPath = () => <output aria-label='Path'>{useLocation().pathname}</output>

const openSearch = async () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <CurrentPath />
        <GlobalSearch />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  act(() => useSearchStore.getState().setOpen(true))
  return screen.findByRole('combobox', { name: 'Search projects and items' })
}

const type = (input: HTMLElement, value: string) => fireEvent.change(input, { target: { value } })

const path = () => screen.getByLabelText('Path').textContent

const mockSearch = (output: SearchOutput) =>
  vi.spyOn(api, 'get').mockImplementation(async () => ({ data: output }))

describe('GlobalSearch', () => {
  beforeEach(() => {
    // Base UI scroll areas wait for running animations; jsdom has no animations API.
    Element.prototype.getAnimations ||= () => []
    act(() => useSearchStore.setState({ isOpen: false }))
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('searches nothing until something is typed', async () => {
    const get = mockSearch({ projects: [], items: [] })
    const input = await openSearch()

    expect(await screen.findByText('Search projects and items by name.')).toBeInTheDocument()
    type(input, '   ')
    await act(() => new Promise((resolve) => setTimeout(resolve, 200)))
    expect(get).not.toHaveBeenCalled()
  })

  it('shows matching projects and items linking to their pages', async () => {
    const get = mockSearch({ projects: [shop], items: [orders] })
    type(await openSearch(), ' shop ')

    const item = await screen.findByRole('option', { name: /Shop orders/ })
    expect(item).toHaveAttribute('href', '/item/i1')
    expect(within(item).getByText('Flowchart · Shop')).toBeInTheDocument()
    expect(within(item).getByText('(archived)')).toBeInTheDocument()
    expect(screen.getAllByRole('option')[0]).toHaveAttribute('href', '/projects/p1')
    expect(get).toHaveBeenCalledExactlyOnceWith(
      '/search',
      expect.objectContaining({ params: { query: 'shop' } }),
    )
  })

  it('opens the highlighted result with Enter and closes', async () => {
    mockSearch({ projects: [shop], items: [orders] })
    const input = await openSearch()
    type(input, 'shop')
    await screen.findByRole('option', { name: /Shop orders/ })

    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.keyDown(input, { key: 'Enter' })

    await waitFor(() => expect(path()).toBe('/item/i1'))
    expect(useSearchStore.getState().isOpen).toBe(false)
  })

  it('opens a clicked result and closes', async () => {
    mockSearch({ projects: [shop], items: [] })
    type(await openSearch(), 'shop')

    fireEvent.click(await screen.findByRole('option', { name: /Shop/ }))

    await waitFor(() => expect(path()).toBe('/projects/p1'))
    expect(useSearchStore.getState().isOpen).toBe(false)
  })

  it('stays open when a result is opened in a new tab', async () => {
    mockSearch({ projects: [shop], items: [] })
    type(await openSearch(), 'shop')

    const option = await screen.findByRole('option', { name: /Shop/ })
    option.addEventListener('click', (event) => event.preventDefault())
    fireEvent.click(option, { ctrlKey: true })

    expect(path()).toBe('/')
    expect(useSearchStore.getState().isOpen).toBe(true)
  })

  it('does not open a result of the previous query with Enter', async () => {
    mockSearch({ projects: [shop], items: [] })
    const input = await openSearch()
    type(input, 'shop')
    await screen.findByRole('option', { name: /Shop/ })

    type(input, 'shopping')
    fireEvent.keyDown(input, { key: 'Enter' })

    expect(path()).toBe('/')
    expect(useSearchStore.getState().isOpen).toBe(true)
  })

  it('says when nothing matches', async () => {
    mockSearch({ projects: [], items: [] })
    type(await openSearch(), 'nope')

    expect(await screen.findByText('No results for “nope”.')).toBeInTheDocument()
  })

  it('offers a retry after a failure', async () => {
    const get = vi
      .spyOn(api, 'get')
      .mockRejectedValueOnce(new Error('Network Error'))
      .mockResolvedValueOnce({ data: { projects: [shop], items: [] } })
    type(await openSearch(), 'shop')

    fireEvent.click(await screen.findByRole('button', { name: /try again|retry/i }))

    expect(await screen.findByRole('option', { name: /Shop/ })).toBeInTheDocument()
    expect(get).toHaveBeenCalledTimes(2)
  })

  it('closes with Escape and starts empty the next time', async () => {
    mockSearch({ projects: [shop], items: [] })
    const input = await openSearch()
    type(input, 'shop')

    fireEvent.keyDown(input, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('combobox')).not.toBeInTheDocument())

    act(() => useSearchStore.getState().setOpen(true))
    expect(await screen.findByRole('combobox')).toHaveValue('')
  })
})
