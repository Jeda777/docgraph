import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useSearchStore } from '@/lib/stores'
import { useSearchShortcut } from './use-search-shortcut'

const Page = () => {
  useSearchShortcut()
  return (
    <div>
      <input aria-label='Canvas' onKeyDown={(event) => event.stopPropagation()} />
      <div role='dialog'>
        <input aria-label='Other dialog' />
      </div>
    </div>
  )
}

const isOpen = () => useSearchStore.getState().isOpen

/** Whether the browser's own handling of the shortcut was prevented. */
const pressShortcut = (target: Element = document.body, init: KeyboardEventInit = {}) =>
  !fireEvent.keyDown(target, { key: 'k', ctrlKey: true, ...init })

describe('useSearchShortcut', () => {
  beforeEach(() => {
    act(() => useSearchStore.setState({ isOpen: false }))
  })

  afterEach(cleanup)

  it('opens and closes the search', () => {
    render(<Page />)

    expect(pressShortcut()).toBe(true)
    expect(isOpen()).toBe(true)

    expect(pressShortcut()).toBe(true)
    expect(isOpen()).toBe(false)
  })

  it('works where the propagation of key events is stopped', () => {
    render(<Page />)

    pressShortcut(screen.getByLabelText('Canvas'))
    expect(isOpen()).toBe(true)
  })

  it('does not flicker while the keys are held', () => {
    render(<Page />)

    pressShortcut()
    expect(pressShortcut(document.body, { repeat: true })).toBe(true)
    expect(isOpen()).toBe(true)
  })

  it('does not open over another dialog, but still keeps the browser from reacting', () => {
    render(<Page />)

    expect(pressShortcut(screen.getByLabelText('Other dialog'))).toBe(true)
    expect(isOpen()).toBe(false)
  })

  it('closes from inside its own dialog', () => {
    render(<Page />)
    act(() => useSearchStore.setState({ isOpen: true }))

    pressShortcut(screen.getByLabelText('Other dialog'))
    expect(isOpen()).toBe(false)
  })

  it('leaves other keys alone', () => {
    render(<Page />)

    expect(pressShortcut(document.body, { key: 'j' })).toBe(false)
    expect(isOpen()).toBe(false)
  })
})
