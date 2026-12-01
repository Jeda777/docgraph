import { SEARCH_QUERY_MAX_LENGTH } from '@docgraph/common/schemas'
import { Search } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { PageError } from '@/components/page-error'
import {
  Autocomplete,
  AutocompleteCollection,
  AutocompleteGroup,
  AutocompleteGroupLabel,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
  AutocompleteStatus,
} from '@/components/reui/autocomplete'
import { Spinner } from '@/components/ui/spinner'
import { useSearch } from '@/lib/api'
import { useDebouncedValue } from '../hooks/use-debounced-value'
import {
  getResultPath,
  type SearchResult,
  type SearchResultGroup,
  toResultGroups,
} from '../lib/search-results.helpers'
import { SearchResultRow } from './search-result-row'

const DEBOUNCE_MS = 150

export type SearchPanelProps = {
  /** Called when a result is followed, so the dialog can close. */
  onNavigate: () => void
}

export const SearchPanel = ({ onNavigate }: SearchPanelProps) => {
  const [input, setInput] = useState('')
  const query = input.trim()
  const debouncedQuery = useDebouncedValue(query, DEBOUNCE_MS)
  const { data, error, isFetching, isPlaceholderData, refetch } = useSearch(debouncedQuery)

  // Results of an earlier query are still shown while the current one is loading.
  const isOutdated = query !== debouncedQuery || isPlaceholderData
  const groups = query && data ? toResultGroups(data) : []
  const hasFailed = query !== '' && !data && error !== null && !isFetching

  const getStatus = () => {
    if (!query) return 'Search projects and items by name.'
    if (hasFailed || groups.length > 0) return null
    if (isOutdated || !data) return 'Searching…'
    return `No results for “${query}”.`
  }

  return (
    <Autocomplete
      inline
      open
      mode='none'
      autoHighlight='always'
      items={groups}
      itemToStringValue={(result: SearchResult) => result.name}
      value={input}
      onValueChange={(value, { reason }) => {
        // Following a result would put its name into the input of the closing dialog.
        if (reason !== 'item-press') setInput(value)
      }}
    >
      <div className='flex items-center gap-2.5 border-b px-4'>
        {isFetching ? (
          <Spinner className='size-4 shrink-0 text-muted-foreground' />
        ) : (
          <Search className='size-4 shrink-0 text-muted-foreground' />
        )}
        <AutocompleteInput
          aria-label='Search projects and items'
          placeholder='Search projects and items…'
          maxLength={SEARCH_QUERY_MAX_LENGTH}
          className='h-12 rounded-none border-0 px-0 text-base focus-visible:ring-0 md:text-sm dark:bg-transparent'
          onKeyDown={(event) => {
            // Enter right after typing must not open a result of the previous query.
            if (event.key === 'Enter' && isOutdated) event.preventBaseUIHandler()
          }}
        />
      </div>

      <AutocompleteStatus className='px-4 py-6 text-center'>{getStatus()}</AutocompleteStatus>

      {hasFailed && (
        <div className='px-4 pb-6'>
          <PageError error={error} onRetry={() => refetch()} />
        </div>
      )}

      <AutocompleteList
        scrollAreaClassName='flex max-h-[min(60dvh,26rem)] flex-col'
        className='not-empty:p-2'
      >
        {(group: SearchResultGroup) => (
          <AutocompleteGroup key={group.label} items={group.items} className='not-first:mt-2'>
            <AutocompleteGroupLabel className='px-2'>{group.label}</AutocompleteGroupLabel>
            <AutocompleteCollection>
              {(result: SearchResult) => (
                <AutocompleteItem
                  key={result.id}
                  value={result}
                  render={<Link to={getResultPath(result)} />}
                  className='cursor-pointer px-2 py-1.5'
                  onClick={(event) => {
                    // Opened in a new tab or window, the search stays.
                    if (!event.ctrlKey && !event.metaKey && !event.shiftKey) onNavigate()
                  }}
                >
                  <SearchResultRow result={result} />
                </AutocompleteItem>
              )}
            </AutocompleteCollection>
          </AutocompleteGroup>
        )}
      </AutocompleteList>
    </Autocomplete>
  )
}
