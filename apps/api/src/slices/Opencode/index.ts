//#region src/slices/Opencode/index.ts
import { Hono } from 'hono'
import type { ApiResponse } from '../Abstracts/Aib.types.js'
import type { OpencodeSessionDTO, OpencodeMessageDTO } from './Opencode.types.js'

const opencodeRouter = new Hono()

const isNode = typeof process !== 'undefined' && process?.versions?.node

let handlersPromise: Promise<any> | null = null
let handlersAvailable = false

function getHandlers(): Promise<any> {
  if (!handlersPromise) {
    if (isNode) {
      handlersPromise = import('./Opencode.handlers.js').then((m) => {
        handlersAvailable = true
        return m.default
      }).catch((err) => {
        console.error('Failed to load Opencode handlers:', err)
        return null
      })
    } else {
      handlersPromise = Promise.resolve(null)
    }
  }
  return handlersPromise
}

opencodeRouter.get('/sessions', async (c) => {
  const handlers = await getHandlers()
  if (!handlers) {
    return c.json<ApiResponse<any>>({ success: false, error: 'OpenCode stats unavailable in production' }, 503)
  }
  try {
    const page = parseInt(c.req.query('page') || '1')
    const pageSize = parseInt(c.req.query('pageSize') || '50')
    const result = await handlers.getOpencodeSessions(page, pageSize)
    return c.json<ApiResponse<{ sessions: OpencodeSessionDTO[]; total: number }>>({
      success: true,
      data: result,
    })
  } catch (error) {
    console.error('Error fetching opencode sessions:', error)
    return c.json<ApiResponse<any>>({ success: false, error: 'Failed to fetch sessions' }, 500)
  }
})

opencodeRouter.get('/stats', async (c) => {
  const handlers = await getHandlers()
  if (!handlers) {
    return c.json<ApiResponse<any>>({ success: false, error: 'OpenCode stats unavailable in production' }, 503)
  }
  try {
    const stats = await handlers.getOpencodeStats()
    return c.json<ApiResponse<typeof stats>>({ success: true, data: stats })
  } catch (error) {
    console.error('Error fetching opencode stats:', error)
    return c.json<ApiResponse<any>>({ success: false, error: 'Failed to fetch stats' }, 500)
  }
})

opencodeRouter.post('/bulk-delete-sessions', async (c) => {
  const handlers = await getHandlers()
  if (!handlers) {
    return c.json<ApiResponse<any>>({ success: false, error: 'OpenCode unavailable in production' }, 503)
  }
  try {
    const { ids } = await c.req.json<{ ids: string[] }>()
    if (!Array.isArray(ids) || ids.length === 0) {
      return c.json<ApiResponse<any>>({ success: false, error: 'No IDs provided' }, 400)
    }
    const deleted = await handlers.deleteOpencodeSessions(ids)
    return c.json<ApiResponse<{ deleted: number }>>({ success: true, data: { deleted } })
  } catch (error) {
    console.error('Error bulk deleting opencode sessions:', error)
    return c.json<ApiResponse<any>>({ success: false, error: 'Failed to delete sessions' }, 500)
  }
})

opencodeRouter.get('/sessions/:id', async (c) => {
  const handlers = await getHandlers()
  if (!handlers) {
    return c.json<ApiResponse<any>>({ success: false, error: 'OpenCode unavailable in production' }, 503)
  }
  try {
    const id = c.req.param('id')
    const session = await handlers.getOpencodeSessionById(id)
    if (!session) {
      return c.json<ApiResponse<OpencodeSessionDTO>>(
        { success: false, error: 'Session not found' },
        404
      )
    }
    return c.json<ApiResponse<OpencodeSessionDTO>>({ success: true, data: session })
  } catch (error) {
    console.error('Error fetching opencode session:', error)
    return c.json<ApiResponse<any>>({ success: false, error: 'Failed to fetch session' }, 500)
  }
})

opencodeRouter.get('/sessions/:id/messages', async (c) => {
  const handlers = await getHandlers()
  if (!handlers) {
    return c.json<ApiResponse<any>>({ success: false, error: 'OpenCode unavailable in production' }, 503)
  }
  try {
    const id = c.req.param('id')
    const messages = await handlers.getOpencodeSessionMessages(id)
    return c.json<ApiResponse<OpencodeMessageDTO[]>>({ success: true, data: messages })
  } catch (error) {
    console.error('Error fetching opencode session messages:', error)
    return c.json<ApiResponse<any>>({ success: false, error: 'Failed to fetch messages' }, 500)
  }
})

opencodeRouter.delete('/sessions/:id', async (c) => {
  const handlers = await getHandlers()
  if (!handlers) {
    return c.json<ApiResponse<any>>({ success: false, error: 'OpenCode unavailable in production' }, 503)
  }
  try {
    const id = c.req.param('id')
    const deleted = await handlers.deleteOpencodeSession(id)
    if (!deleted) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Session not found' }, 404)
    }
    return c.json<ApiResponse<null>>({ success: true, data: null })
  } catch (error) {
    console.error('Error deleting opencode session:', error)
    return c.json<ApiResponse<any>>({ success: false, error: 'Failed to delete session' }, 500)
  }
})

export { opencodeRouter }
export default opencodeRouter
//#endregion
