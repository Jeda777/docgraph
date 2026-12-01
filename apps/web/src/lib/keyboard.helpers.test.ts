import { describe, expect, it } from 'vitest'
import { getSearchShortcutLabel, isSearchShortcut } from './keyboard.helpers'

const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'

const keydown = (init: KeyboardEventInit) => new KeyboardEvent('keydown', { key: 'k', ...init })

describe('isSearchShortcut', () => {
  it.each([
    ['Ctrl+K on Windows', { ctrlKey: true }, WINDOWS, true],
    ['Cmd+K on macOS', { metaKey: true }, MAC, true],
    ['Ctrl+K on a Cyrillic layout', { key: 'л', code: 'KeyK', ctrlKey: true }, WINDOWS, true],
    ['Ctrl+K with Caps Lock', { key: 'K', ctrlKey: true }, WINDOWS, true],
    ['K alone', {}, WINDOWS, false],
    ['Ctrl+K on macOS, which edits text', { ctrlKey: true }, MAC, false],
    ['Win+K', { metaKey: true }, WINDOWS, false],
    ['Ctrl+Shift+K', { ctrlKey: true, shiftKey: true }, WINDOWS, false],
    ['Ctrl+Alt+K', { ctrlKey: true, altKey: true }, WINDOWS, false],
    ['another letter', { key: 'j', ctrlKey: true }, WINDOWS, false],
  ])('%s', (_name, init, userAgent, expected) => {
    expect(isSearchShortcut(keydown(init), userAgent)).toBe(expected)
  })
})

describe('getSearchShortcutLabel', () => {
  it('uses the notation of the platform', () => {
    expect(getSearchShortcutLabel(MAC)).toBe('⌘K')
    expect(getSearchShortcutLabel(WINDOWS)).toBe('Ctrl+K')
  })
})
