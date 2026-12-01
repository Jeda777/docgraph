import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { SearchPanel } from './search-panel'

export type SearchDialogProps = {
  isOpen: boolean
  setOpen: (open: boolean) => void
}

export const SearchDialog = ({ isOpen, setOpen }: SearchDialogProps) => (
  <Dialog open={isOpen} onOpenChange={(open) => setOpen(open)}>
    <DialogContent
      showCloseButton={false}
      className='top-[12dvh] translate-y-0 gap-0 overflow-hidden p-0 shadow-lift sm:max-w-xl'
    >
      <DialogTitle className='sr-only'>Search</DialogTitle>
      <DialogDescription className='sr-only'>Find projects and items by name.</DialogDescription>
      {/* Unmounts with the closed dialog, so every search starts empty. */}
      <SearchPanel onNavigate={() => setOpen(false)} />
    </DialogContent>
  </Dialog>
)
