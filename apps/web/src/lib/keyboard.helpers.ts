export const isApplePlatform = (userAgent = navigator.userAgent) =>
  /Mac|iPhone|iPad/.test(userAgent)

/**
 * The letter of a shortcut key. Non-Latin layouts (e.g. Cyrillic) report their own letter in
 * `key`, so they fall back to the physical key in `code`.
 */
export const shortcutLetter = (event: KeyboardEvent) =>
  /^[a-z]$/i.test(event.key)
    ? event.key.toLowerCase()
    : event.code.replace(/^Key/, '').toLowerCase()

export const getSearchShortcutLabel = (userAgent = navigator.userAgent) =>
  isApplePlatform(userAgent) ? '⌘K' : 'Ctrl+K'

/** Cmd+K on Apple platforms, where Ctrl+K deletes to the end of the line; Ctrl+K elsewhere. */
export const isSearchShortcut = (event: KeyboardEvent, userAgent = navigator.userAgent) => {
  const [modifier, otherModifier] = isApplePlatform(userAgent)
    ? [event.metaKey, event.ctrlKey]
    : [event.ctrlKey, event.metaKey]
  if (!modifier || otherModifier || event.altKey || event.shiftKey) return false
  return shortcutLetter(event) === 'k'
}
