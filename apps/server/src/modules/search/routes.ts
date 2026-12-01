import { type SearchOutput, searchInputSchema } from '@docgraph/common/schemas'
import { Hono } from 'hono'
import { zValidator } from '../../lib/validator'
import { requireAuth } from '../auth/middleware'
import { search } from './service'

export const searchRouter = new Hono().basePath('/search').use('*', requireAuth)

searchRouter.get('/', zValidator('query', searchInputSchema), async (c) => {
  const user = c.get('user')
  const input = c.req.valid('query')
  const results = await search(input, user)
  return c.json(results satisfies SearchOutput)
})
