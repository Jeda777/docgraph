import { create } from 'zustand'

export type SearchStore = {
  isOpen: boolean
  setOpen: (isOpen: boolean) => void
}

/** Whether the global search dialog is open; it can be opened from anywhere in the app. */
export const useSearchStore = create<SearchStore>()((set) => ({
  isOpen: false,
  setOpen: (isOpen) => set({ isOpen }),
}))
