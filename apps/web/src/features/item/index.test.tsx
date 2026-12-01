import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { Link, MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ItemPage } from './index'

const FIRST_ID = '01ARZ3NDEKTSV4RRFFQ69G5FAV'
const SECOND_ID = '01BX5ZZKBKACTAV9WEVGEMMVRZ'

vi.mock('./components/item-view', () => ({
  ItemView: ({ itemId }: { itemId: string }) => {
    const [openedWith] = useState(itemId)
    return <div>Opened with {openedWith}</div>
  },
}))

const renderPage = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Link to={`/item/${SECOND_ID}`}>Other item</Link>
      <Routes>
        <Route path='/item/:itemId' element={<ItemPage />} />
        <Route path='/' element={<div>Project list</div>} />
      </Routes>
    </MemoryRouter>,
  )

describe('ItemPage', () => {
  afterEach(cleanup)

  it('starts anew when going straight to another item', () => {
    renderPage(`/item/${FIRST_ID}`)
    expect(screen.getByText(`Opened with ${FIRST_ID}`)).toBeInTheDocument()

    fireEvent.click(screen.getByText('Other item'))
    expect(screen.getByText(`Opened with ${SECOND_ID}`)).toBeInTheDocument()
  })

  it('sends an invalid id to the project list', () => {
    renderPage('/item/nope')

    expect(screen.getByText('Project list')).toBeInTheDocument()
  })
})
