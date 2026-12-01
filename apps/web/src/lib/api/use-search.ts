import type { SearchInput, SearchOutput } from '@docgraph/common/schemas'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api } from './api'
import { SEARCH_QUERY_KEY } from './query-keys'

/** An empty query searches nothing; results of the previous query stay until the next arrive. */
export const useSearch = (query: string) => {
  return useQuery({
    queryKey: SEARCH_QUERY_KEY(query),
    queryFn: async ({ signal }) => {
      const params: SearchInput = { query }
      const res = await api.get<SearchOutput>('/search', { params, signal })
      return res.data
    },
    enabled: query !== '',
    placeholderData: keepPreviousData,
  })
}
