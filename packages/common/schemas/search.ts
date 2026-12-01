import { z } from 'zod'
import { nonEmptyStringSchema } from './common'
import { itemSchema } from './item'
import { projectSchema } from './project'

export const SEARCH_QUERY_MAX_LENGTH = 255

/** The most results of one kind (projects, items) a search returns. */
export const SEARCH_RESULTS_LIMIT = 10

export const searchInputSchema = z.object({
  query: nonEmptyStringSchema.max(SEARCH_QUERY_MAX_LENGTH),
})
export type SearchInput = z.infer<typeof searchInputSchema>

export const searchProjectSchema = projectSchema.pick({ id: true, name: true, isArchived: true })
export type SearchProject = z.infer<typeof searchProjectSchema>

export const searchItemSchema = itemSchema
  .pick({ id: true, name: true, type: true, projectId: true })
  .extend({
    projectName: projectSchema.shape.name,
    /** The item or its whole project is archived. */
    isArchived: z.boolean(),
  })
export type SearchItem = z.infer<typeof searchItemSchema>

export const searchOutputSchema = z.object({
  projects: z.array(searchProjectSchema),
  items: z.array(searchItemSchema),
})
export type SearchOutput = z.infer<typeof searchOutputSchema>
