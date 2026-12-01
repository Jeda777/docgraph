import type { SearchInput } from '@docgraph/common/schemas'
import type { Actor } from '../auth/actor'
import { isItemInKeyScope } from '../auth/api-key-scope'
import { searchRepository } from './repo'

/** Finds the projects and items the actor may see by their names. */
export const search = async ({ query }: SearchInput, actor: Actor) => {
  const [projects, items] = await Promise.all([
    searchRepository.findProjects(query, actor),
    searchRepository.findItems(query, actor),
  ])

  return {
    projects,
    items: items.filter((item) => isItemInKeyScope(actor, item.projectId, item.id)),
  }
}
