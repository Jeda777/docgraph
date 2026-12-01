import { SEARCH_RESULTS_LIMIT } from '@docgraph/common/schemas'
import { and, asc, desc, eq, ilike, inArray, type SQL, sql } from 'drizzle-orm'
import type { PgColumn } from 'drizzle-orm/pg-core'
import { type DbOrTx, db, items, projects } from '../../db'
import type { Actor } from '../auth/actor'
import { visibleProjectIds } from '../project/access'

/** Makes LIKE wildcards in user input match literally. */
const escapeLike = (text: string) => text.replace(/[\\%_]/g, '\\$&')

/** Every word of the query occurs in the name, in any order and case. */
const nameMatches = (name: PgColumn, query: string) =>
  and(...query.split(/\s+/).map((word) => ilike(name, `%${escapeLike(word)}%`)))

/** Active rows first, then names starting with the query, then alphabetically. */
const bestMatchFirst = (
  id: PgColumn,
  name: PgColumn,
  isArchived: SQL | PgColumn,
  query: string,
) => [
  asc(isArchived),
  desc(ilike(name, `${escapeLike(query)}%`)),
  asc(sql`lower(${name})`),
  asc(id),
]

const isItemArchived = sql<boolean>`(${items.isArchived} or ${projects.isArchived})`

export const searchRepository = {
  async findProjects(query: string, actor: Actor, tx: DbOrTx = db) {
    return tx
      .select({ id: projects.id, name: projects.name, isArchived: projects.isArchived })
      .from(projects)
      .where(
        and(inArray(projects.id, visibleProjectIds(actor, tx)), nameMatches(projects.name, query)),
      )
      .orderBy(...bestMatchFirst(projects.id, projects.name, projects.isArchived, query))
      .limit(SEARCH_RESULTS_LIMIT)
  },

  async findItems(query: string, actor: Actor, tx: DbOrTx = db) {
    return tx
      .select({
        id: items.id,
        name: items.name,
        type: items.type,
        projectId: items.projectId,
        projectName: projects.name,
        isArchived: isItemArchived,
      })
      .from(items)
      .innerJoin(projects, eq(items.projectId, projects.id))
      .where(
        and(inArray(items.projectId, visibleProjectIds(actor, tx)), nameMatches(items.name, query)),
      )
      .orderBy(...bestMatchFirst(items.id, items.name, isItemArchived, query))
      .limit(SEARCH_RESULTS_LIMIT)
  },
}
