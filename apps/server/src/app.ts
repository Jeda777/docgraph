import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { serveStatic } from '@hono/node-server/serve-static'
import { type Context, Hono } from 'hono'
import { crdtWebSocket } from './crdt'
import { csrfProtection, requireSameOrigin } from './lib/csrf'
import { handleError, handleNotFound, requestLogger } from './lib/http-logging'
import { apiBodyLimit, mcpBodyLimit, securityHeaders } from './lib/security'
import { log } from './logger'
import { authRouter } from './modules/auth/routes'
import { itemsRouter } from './modules/item/routes'
import { mcpRouter } from './modules/mcp/routes'
import { projectsRouter } from './modules/project/routes'
import { searchRouter } from './modules/search/routes'
import { usersRouter } from './modules/user/routes'
import { STATIC_DIR } from './paths'

const logger = log('http')

/**
 * Hashed assets under `/assets/` are cached forever (so `apps/web/public/assets/` must stay
 * empty); other `public/` files are revalidated every time. So are range requests: `onFound`
 * also runs for a 416, which must not be cached as immutable.
 */
const setStaticCacheControl = (_path: string, c: Context) => {
  const isFullHashedAsset = c.req.path.startsWith('/assets/') && !c.req.header('range')
  c.header('Cache-Control', isFullHashedAsset ? 'public, max-age=31536000, immutable' : 'no-cache')
}

/** index.html, also as the SPA fallback for any path, so it must never be cached as an asset. */
const setIndexCacheControl = (_path: string, c: Context) => {
  c.header('Cache-Control', 'no-cache')
}

export type CreateAppOptions = {
  /** Directory of the built frontend; without an `index.html` there, only the API is served. */
  staticDir?: string
}

/** The HTTP app: API routes, MCP, the CRDT WebSocket upgrade and the built frontend. */
export const createApp = ({ staticDir = STATIC_DIR }: CreateAppOptions = {}) => {
  const app = new Hono()

  app.onError(handleError)
  app.notFound(handleNotFound)
  app.use('*', securityHeaders)
  // Static assets and the frequent /health probe are left out to keep the log readable
  app.use('/api/*', requestLogger)
  app.use('/mcp/*', requestLogger)
  // Only /api is cookie-authenticated; /mcp uses an x-api-key header browsers never attach by themselves
  app.use('/api/*', csrfProtection)
  // After the logger, so rejected bodies show up in the log
  app.use('/api/*', apiBodyLimit)
  app.use('/mcp/*', mcpBodyLimit)

  app.get('/health', (c) => c.json({ status: 'ok' }))
  app.get('/ws', requireSameOrigin, crdtWebSocket)
  app.route('/', mcpRouter)
  app.route('/api', authRouter)
  app.route('/api', itemsRouter)
  app.route('/api', projectsRouter)
  app.route('/api', searchRouter)
  app.route('/api', usersRouter)
  // Must precede the SPA fallback below, which would answer unknown API routes with index.html
  app.all('/api/*', handleNotFound)
  app.all('/mcp/*', handleNotFound)

  if (!existsSync(join(staticDir, 'index.html'))) {
    logger.warn(`Static directory ${staticDir} not found, serving API only`)
    return app
  }

  app.use(
    '*',
    serveStatic({ root: staticDir, precompressed: true, onFound: setStaticCacheControl }),
  )
  app.get(
    '*',
    serveStatic({
      root: staticDir,
      precompressed: true,
      path: 'index.html',
      onFound: setIndexCacheControl,
    }),
  )

  return app
}
