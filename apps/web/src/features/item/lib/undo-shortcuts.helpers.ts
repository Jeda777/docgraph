import { isApplePlatform, shortcutLetter } from '@/lib/keyboard.helpers'

/** Shortcut hints for tooltips, in the notation of the user's platform. */
export const getUndoShortcutLabels = (userAgent = navigator.userAgent) =>
  isApplePlatform(userAgent)
    ? { undo: '⌘Z', redo: '⇧⌘Z' }
    : { undo: 'Ctrl+Z', redo: 'Ctrl+Shift+Z' }

/**
 * Ctrl/Cmd+Z undoes; Ctrl/Cmd+Shift+Z and Ctrl+Y redo. Cmd+Y stays with the browser, where it
 * opens the history on macOS.
 */
export const getUndoShortcut = (event: KeyboardEvent): 'undo' | 'redo' | null => {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return null
  const letter = shortcutLetter(event)
  if (letter === 'z') return event.shiftKey ? 'redo' : 'undo'
  if (letter === 'y' && event.ctrlKey && !event.shiftKey) return 'redo'
  return null
}
