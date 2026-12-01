import { useEffect, useEffectEvent } from 'react'
import { isSearchShortcut } from '@/lib/keyboard.helpers'
import { useSearchStore } from '@/lib/stores'

/** Search would open on top of these, leaving them open underneath. */
const BLOCKING_SELECTOR = '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]'

/** Window-wide Ctrl/Cmd+K: opens the search, or closes it when open. */
export const useSearchShortcut = () => {
  const isOpen = useSearchStore((state) => state.isOpen)
  const setOpen = useSearchStore((state) => state.setOpen)

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (!isSearchShortcut(event)) return
    // Also when nothing opens, or the browser would move the focus to its own search bar.
    event.preventDefault()
    if (event.repeat) return
    if (isOpen) return setOpen(false)
    if (event.target instanceof Element && event.target.closest(BLOCKING_SELECTOR)) return
    setOpen(true)
  })

  useEffect(() => {
    // Capturing, so it also works where the propagation of key events is stopped.
    window.addEventListener('keydown', onKeyDown, { capture: true })
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true })
  }, [])
}
