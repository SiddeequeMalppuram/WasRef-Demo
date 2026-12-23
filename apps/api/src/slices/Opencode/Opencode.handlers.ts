//#region src/slices/Opencode/Opencode.handlers.ts
import { createClient } from '@libsql/client'
import { existsSync } from 'fs'
import type { OpencodeSessionDTO, OpencodeMessageDTO } from './Opencode.types.js'

const OPENCODE_DB_PATH = process.env.OPENCODE_DB_PATH ||
  (process.platform === 'win32'
    ? `${process.env.LOCALAPPDATA}\\..\\..\\.local\\share\\opencode\\opencode.db`
    : `${process.env.HOME}/.local/share/opencode/opencode.db`)

const PROJECT_WORKTREE = process.env.OPENCODE_WORKTREE || process.cwd()

function isOpencodeAvailable(): boolean {
  try {
    return existsSync(OPENCODE_DB_PATH)
  } catch {
    return false
  }
}

function getOpencodeClient() {
  return createClient({ url: `file:${OPENCODE_DB_PATH}` })
}

async function getProjectId(): Promise<string | null> {
  if (!isOpencodeAvailable()) return null
  const opencode = getOpencodeClient()
  try {
    const rs = await opencode.execute({
      sql: 'SELECT id FROM project WHERE worktree = ?',
      args: [PROJECT_WORKTREE],
    })
    return rs.rows.length > 0 ? String(rs.rows[0].id) : null
  } finally {
    opencode.close()
  }
}

async function getOpencodeSessions(
  page: number = 1,
  pageSize: number = 50
): Promise<{ sessions: OpencodeSessionDTO[]; total: number }> {
  const projectId = await getProjectId()
  if (!projectId) return { sessions: [], total: 0 }

  const opencode = getOpencodeClient()
  try {
    const countRs = await opencode.execute({
      sql: 'SELECT COUNT(*) as total FROM session WHERE project_id = ?',
      args: [projectId],
    })
    const total = Number(countRs.rows[0].total)

    const offset = (page - 1) * pageSize
    const rs = await opencode.execute({
      sql: `SELECT
        s.id, s.title, s.time_created, s.time_updated, s.model,
        s.cost, s.tokens_input, s.tokens_output, s.tokens_reasoning,
        s.tokens_cache_read, s.tokens_cache_write,
        s.summary_additions, s.summary_deletions, s.summary_files,
        (SELECT COUNT(*) FROM session_message sm WHERE sm.session_id = s.id) AS message_count
      FROM session s
      WHERE s.project_id = ?
      ORDER BY s.time_updated DESC
      LIMIT ? OFFSET ?`,
      args: [projectId, pageSize, offset],
    })

    const sessions: OpencodeSessionDTO[] = rs.rows.map((row: any) => ({
      id: String(row.id),
      title: String(row.title),
      timeCreated: Number(row.time_created),
      timeUpdated: Number(row.time_updated),
      model: row.model ? String(row.model) : null,
      cost: Number(row.cost),
      tokensInput: Number(row.tokens_input),
      tokensOutput: Number(row.tokens_output),
      tokensReasoning: Number(row.tokens_reasoning),
      tokensCacheRead: Number(row.tokens_cache_read),
      tokensCacheWrite: Number(row.tokens_cache_write),
      summaryAdditions: row.summary_additions != null ? Number(row.summary_additions) : null,
      summaryDeletions: row.summary_deletions != null ? Number(row.summary_deletions) : null,
      summaryFiles: row.summary_files != null ? Number(row.summary_files) : null,
      messageCount: Number(row.message_count),
    }))

    return { sessions, total }
  } finally {
    opencode.close()
  }
}

async function getOpencodeSessionById(id: string): Promise<OpencodeSessionDTO | null> {
  const opencode = getOpencodeClient()
  try {
    const rs = await opencode.execute({
      sql: `SELECT
        s.id, s.title, s.time_created, s.time_updated, s.model,
        s.cost, s.tokens_input, s.tokens_output, s.tokens_reasoning,
        s.tokens_cache_read, s.tokens_cache_write,
        s.summary_additions, s.summary_deletions, s.summary_files,
        (SELECT COUNT(*) FROM session_message sm WHERE sm.session_id = s.id) AS message_count
      FROM session s WHERE s.id = ?`,
      args: [id],
    })

    if (rs.rows.length === 0) return null
    const row: any = rs.rows[0]
    return {
      id: String(row.id),
      title: String(row.title),
      timeCreated: Number(row.time_created),
      timeUpdated: Number(row.time_updated),
      model: row.model ? String(row.model) : null,
      cost: Number(row.cost),
      tokensInput: Number(row.tokens_input),
      tokensOutput: Number(row.tokens_output),
      tokensReasoning: Number(row.tokens_reasoning),
      tokensCacheRead: Number(row.tokens_cache_read),
      tokensCacheWrite: Number(row.tokens_cache_write),
      summaryAdditions: row.summary_additions != null ? Number(row.summary_additions) : null,
      summaryDeletions: row.summary_deletions != null ? Number(row.summary_deletions) : null,
      summaryFiles: row.summary_files != null ? Number(row.summary_files) : null,
      messageCount: Number(row.message_count),
    }
  } finally {
    opencode.close()
  }
}

async function getOpencodeSessionMessages(
  sessionId: string
): Promise<OpencodeMessageDTO[]> {
  const opencode = getOpencodeClient()
  try {
    const rs = await opencode.execute({
      sql: `SELECT sm.id, sm.session_id, sm.type, sm.seq, sm.time_created, sm.data
        FROM session_message sm
        WHERE sm.session_id = ?
        ORDER BY sm.seq ASC`,
      args: [sessionId],
    })

    return rs.rows.map((row: any) => ({
      id: String(row.id),
      sessionId: String(row.session_id),
      type: String(row.type),
      seq: Number(row.seq),
      timeCreated: Number(row.time_created),
      data: String(row.data),
    }))
  } finally {
    opencode.close()
  }
}

async function getOpencodeStats(): Promise<{
  totalSessions: number
  totalCost: number
  totalTokensInput: number
  totalTokensOutput: number
}> {
  const projectId = await getProjectId()
  if (!projectId) return { totalSessions: 0, totalCost: 0, totalTokensInput: 0, totalTokensOutput: 0 }

  const opencode = getOpencodeClient()
  try {
    const rs = await opencode.execute({
      sql: `SELECT
        COUNT(*) AS total_sessions,
        COALESCE(SUM(cost), 0) AS total_cost,
        COALESCE(SUM(tokens_input), 0) AS total_tokens_input,
        COALESCE(SUM(tokens_output), 0) AS total_tokens_output
      FROM session WHERE project_id = ?`,
      args: [projectId],
    })

    const row: any = rs.rows[0]
    return {
      totalSessions: Number(row.total_sessions),
      totalCost: Number(row.total_cost),
      totalTokensInput: Number(row.total_tokens_input),
      totalTokensOutput: Number(row.total_tokens_output),
    }
  } finally {
    opencode.close()
  }
}

async function deleteOpencodeSession(id: string): Promise<boolean> {
  const opencode = getOpencodeClient()
  try {
    const rs = await opencode.execute({ sql: 'DELETE FROM session_message WHERE session_id = ?', args: [id] })
    const rs2 = await opencode.execute({ sql: 'DELETE FROM session WHERE id = ?', args: [id] })
    return rs2.rowsAffected > 0
  } finally {
    opencode.close()
  }
}

async function deleteOpencodeSessions(ids: string[]): Promise<number> {
  if (ids.length === 0) return 0
  const opencode = getOpencodeClient()
  try {
    let deleted = 0
    const tx = await opencode.transaction('write')
    try {
      for (const id of ids) {
        await tx.execute({ sql: 'DELETE FROM session_message WHERE session_id = ?', args: [id] })
        const rs = await tx.execute({ sql: 'DELETE FROM session WHERE id = ?', args: [id] })
        deleted += rs.rowsAffected
      }
      await tx.commit()
    } catch (err) {
      await tx.rollback()
      throw err
    } finally {
      tx.close()
    }
    return deleted
  } finally {
    opencode.close()
  }
}

export default {
  getOpencodeSessions,
  getOpencodeSessionById,
  getOpencodeSessionMessages,
  getOpencodeStats,
  deleteOpencodeSession,
  deleteOpencodeSessions,
}
//#endregion
