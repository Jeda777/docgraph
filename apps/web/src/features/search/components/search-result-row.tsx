import { ItemTypeTile } from '@/components/item-type/item-type-tile'
import { ITEM_TYPES_CONFIG } from '@/components/item-type/item-types.config'
import { ProjectMark } from '@/components/project-mark'
import { ArchivedBadge } from '@/components/sortable-list/archived-badge'
import { cn } from '@/lib/utils'
import type { SearchResult } from '../lib/search-results.helpers'

export type SearchResultRowProps = {
  result: SearchResult
}

export const SearchResultRow = ({ result }: SearchResultRowProps) => (
  <span className={cn('flex min-w-0 flex-1 items-center gap-3', result.isArchived && 'opacity-60')}>
    {result.kind === 'project' ? (
      <ProjectMark seed={result.id} name={result.name} className='size-8 rounded-lg text-sm' />
    ) : (
      <ItemTypeTile type={result.type} />
    )}
    <span className='flex min-w-0 flex-1 flex-col leading-tight'>
      <span className='truncate font-medium'>
        {result.name}
        {result.isArchived && (
          <>
            {' '}
            <span className='sr-only'>(archived)</span>
          </>
        )}
      </span>
      {result.kind === 'item' && (
        <span className='truncate text-xs text-muted-foreground'>
          {ITEM_TYPES_CONFIG[result.type].label} · {result.projectName}
        </span>
      )}
    </span>
    {result.isArchived && <ArchivedBadge />}
  </span>
)
