import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Link, MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ItemProjectContext } from '../../lib/item-project-context'
import { EditorHeader, type EditorHeaderProps } from './editor-header'

afterEach(cleanup)

vi.mock('@/lib/api', () => ({
  useMe: () => ({ name: 'jane doe', email: 'jane@example.com', isAdmin: false }),
  useLogout: () => ({ mutate: vi.fn() }),
}))

const header = (props: Partial<EditorHeaderProps> = {}) => (
  <EditorHeader
    itemName='Orders schema'
    itemType='DATABASE_DIAGRAM'
    exportFormats={[]}
    {...props}
  />
)

const renderHeader = (props: Partial<EditorHeaderProps> = {}) =>
  render(
    <MemoryRouter initialEntries={['/items/1']}>
      <Routes>
        <Route path='/items/1' element={header(props)} />
      </Routes>
    </MemoryRouter>,
  )

const openMenu = () => fireEvent.click(screen.getByRole('button', { name: 'Menu' }))
const openExport = () => fireEvent.click(screen.getByRole('menuitem', { name: 'Export' }))

describe('EditorHeader', () => {
  it('shows the item name and its type', () => {
    renderHeader()

    expect(screen.getByText('Orders schema')).toBeInTheDocument()
    expect(screen.getByText('Database')).toBeInTheDocument()
  })

  it('shows read-only instead of the type and hides import', () => {
    renderHeader({
      readOnly: true,
      onImportClick: vi.fn(),
      exportFormats: [{ label: 'PNG', onSelect: vi.fn() }],
    })
    openMenu()

    expect(screen.getByText('Read-only')).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Import' })).not.toBeInTheDocument()
  })

  it('leaves out the menu when there is nothing to export or import', () => {
    renderHeader({ readOnly: true, onImportClick: vi.fn() })

    expect(screen.queryByRole('button', { name: 'Menu' })).not.toBeInTheDocument()
  })

  it('runs the chosen export and import', () => {
    const onPng = vi.fn()
    const onImportClick = vi.fn()
    renderHeader({ exportFormats: [{ label: 'PNG', onSelect: onPng }], onImportClick })

    openMenu()
    openExport()
    fireEvent.click(screen.getByRole('menuitem', { name: 'PNG' }))
    expect(onPng).toHaveBeenCalledOnce()

    openMenu()
    fireEvent.click(screen.getByRole('menuitem', { name: 'Import' }))
    expect(onImportClick).toHaveBeenCalledOnce()
  })

  it('goes back to the project, also when the user came from another item', () => {
    render(
      <MemoryRouter initialEntries={['/items/0']}>
        <ItemProjectContext value='7'>
          <Routes>
            <Route path='/projects/7' element={<p>Project page</p>} />
            <Route path='/items/0' element={<Link to='/items/1'>Other item</Link>} />
            <Route path='/items/1' element={header()} />
          </Routes>
        </ItemProjectContext>
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('link', { name: 'Other item' }))
    fireEvent.click(screen.getByRole('link', { name: 'Back to project' }))

    expect(screen.getByText('Project page')).toBeInTheDocument()
  })
})
