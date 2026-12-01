import type { SearchItem, SearchOutput, SearchProject } from '@docgraph/common/schemas'

export type SearchResult = ({ kind: 'project' } & SearchProject) | ({ kind: 'item' } & SearchItem)

export type SearchResultGroup = { label: string; items: SearchResult[] }

/** Search results as labelled groups, without empty ones. */
export const toResultGroups = ({ projects, items }: SearchOutput): SearchResultGroup[] => {
  const groups: SearchResultGroup[] = [
    { label: 'Projects', items: projects.map((project) => ({ kind: 'project', ...project })) },
    { label: 'Items', items: items.map((item) => ({ kind: 'item', ...item })) },
  ]
  return groups.filter((group) => group.items.length > 0)
}

export const getResultPath = ({ kind, id }: SearchResult) =>
  kind === 'project' ? `/projects/${id}` : `/item/${id}`
