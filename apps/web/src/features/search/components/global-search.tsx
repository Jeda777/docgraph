import { Suspense, useEffect } from 'react'
import { lazyNamed } from '@/lib/lazy-named'
import { useSearchStore } from '@/lib/stores'
import { useSearchShortcut } from '../hooks/use-search-shortcut'

const SearchDialog = lazyNamed(() => import('./search-dialog'), 'SearchDialog')

/** The search dialog with its keyboard shortcut, for every page behind the login. */
export const GlobalSearch = () => {
  const isOpen = useSearchStore((state) => state.isOpen)
  const setOpen = useSearchStore((state) => state.setOpen)
  useSearchShortcut()

  // A session that ends with the dialog open must not greet the next login with it.
  useEffect(() => () => setOpen(false), [setOpen])

  return (
    <Suspense>
      <SearchDialog isOpen={isOpen} setOpen={setOpen} />
    </Suspense>
  )
}
