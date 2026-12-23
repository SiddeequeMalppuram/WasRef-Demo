//#region features/Opencode/OpencodeSessions.tsx
import { useState, useEffect } from 'react'
import { Loader2, Trash2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { AibCardError } from '@/core/AibComponents/AibCard'
import { AibButtonRefresh } from '@/core/AibComponents/AibButton'
import { getOpencodeSessions, getOpencodeStats, getOpencodeSessionMessages, deleteOpencodeSession, deleteOpencodeSessions } from './Opencode.api'
import type { OpencodeSessionDTO, OpencodeStats, OpencodeMessageDTO } from './Opencode.types'

function formatDate(ts: number): string {
  return new Date(ts).toLocaleString()
}

function formatCost(cost: number): string {
  return `$${cost.toFixed(4)}`
}

function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return String(n)
}

function parseModel(json: string | null): string {
  if (!json) return '\u2014'
  try {
    const m = JSON.parse(json)
    return `${m.providerID}/${m.id}`
  } catch {
    return json
  }
}

export function OpencodeSessions() {
  const [sessions, setSessions] = useState<OpencodeSessionDTO[]>([])
  const [stats, setStats] = useState<OpencodeStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const pageSize = 10
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [messages, setMessages] = useState<OpencodeMessageDTO[]>([])
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false)

  async function loadData(p: number) {
    setLoading(true)
    setError(null)
    try {
      const [sessionsResult, statsResult] = await Promise.all([
        getOpencodeSessions(p, pageSize),
        getOpencodeStats(),
      ])
      setSessions(sessionsResult.sessions)
      setTotal(sessionsResult.total)
      setStats(statsResult)
    } catch (err: any) {
      setError(err.message || 'Failed to load sessions')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData(page) }, [page])

  async function toggleExpand(session: OpencodeSessionDTO) {
    if (expandedId === session.id) {
      setExpandedId(null)
      setMessages([])
      return
    }
    setExpandedId(session.id)
    setLoadingMessages(true)
    try {
      const msgs = await getOpencodeSessionMessages(session.id)
      setMessages(msgs)
    } catch {
      setMessages([])
    } finally {
      setLoadingMessages(false)
    }
  }

  async function handleDelete(id: string) {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id)
      return
    }
    setConfirmDeleteId(null)
    try {
      await deleteOpencodeSession(id)
      setSelectedIds((prev) => { const next = new Set(prev); next.delete(id); return next })
      loadData(page)
    } catch (err: any) {
      setError(err.message || 'Failed to delete session')
    }
  }

  async function handleBulkDelete() {
    if (!confirmBulkDelete) {
      setConfirmBulkDelete(true)
      return
    }
    setConfirmBulkDelete(false)
    try {
      await deleteOpencodeSessions([...selectedIds])
      setSelectedIds(new Set())
      loadData(page)
    } catch (err: any) {
      setError(err.message || 'Failed to delete sessions')
    }
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
    setConfirmBulkDelete(false)
  }

  function toggleSelectAll() {
    if (selectedIds.size === sessions.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(sessions.map((s) => s.id)))
    }
    setConfirmBulkDelete(false)
  }

  const totalPages = Math.ceil(total / pageSize)

  return (
    <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>OpenCode Sessions</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {selectedIds.size > 0 && (<>
            {/* Button for Bulk Delete */}
            <button
              onClick={handleBulkDelete}
              style={{
                padding: '6px 14px',
                border: '1px solid #ef4444',
                borderRadius: '6px',
                backgroundColor: confirmBulkDelete ? '#ef4444' : '#fef2f2',
                color: confirmBulkDelete ? '#fff' : '#ef4444',
                cursor: 'pointer',
                fontSize: '0.8125rem',
                fontWeight: 600,
                whiteSpace: 'nowrap',
              }}
            >
              {confirmBulkDelete ? `Confirm delete ${selectedIds.size}?` : `Delete ${selectedIds.size} selected`}
            </button>
          </>)}
          {/* AibButton for  Refresh */}
          <AibButtonRefresh onClick={() => { loadData(page); setSelectedIds(new Set()); setConfirmBulkDelete(false) }} loading={loading} />
        </div>
      </div>

      {stats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '20px' }}>
          <StatsCard label="Total Sessions" value={String(stats.totalSessions)} />
          <StatsCard label="Total Cost" value={formatCost(stats.totalCost)} />
          <StatsCard label="Input Tokens" value={formatTokens(stats.totalTokensInput)} />
          <StatsCard label="Output Tokens" value={formatTokens(stats.totalTokensOutput)} />
        </div>
      )}

      {/* AibCard for  Error */}
      {error && <AibCardError error={error} />}

      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginBottom: '12px' }}>
          {/* Button for Previous Page */}
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            style={pageBtnStyle(page === 1)}
          >
            Previous
          </button>
          <span style={{ padding: '6px 12px', fontSize: '0.875rem' }}>
            Page {page} of {totalPages}
          </span>
          {/* Button for Next Page */}
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            style={pageBtnStyle(page === totalPages)}
          >
            Next
          </button>
        </div>
      )}

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
          <Loader2 style={{ animation: 'spin 1s linear infinite' }} size={32} />
        </div>
      ) : (
        <>
          {/* Card for  Sessions */}
          <Card>
            <CardContent style={{ padding: 0 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #e5e7eb', backgroundColor: '#f9fafb' }}>
                    {/* Table Headers */}
                    <th style={{ ...thStyle, width: '36px', padding: '8px 4px 8px 12px' }}>
                      {/* Checkbox for Select All */}
                      <input
                        type="checkbox"
                        checked={selectedIds.size === sessions.length && sessions.length > 0}
                        onChange={toggleSelectAll}
                        style={{ cursor: 'pointer' }}
                      />
                    </th>
                    <th style={thStyle}>Session ID</th>
                    <th style={thStyle}>Title</th>
                    <th style={thStyle}>Model</th>
                    <th style={{ ...thStyle, textAlign: 'right' }}>Cost</th>
                    <th style={{ ...thStyle, textAlign: 'right' }}>Tokens In</th>
                    <th style={{ ...thStyle, textAlign: 'right' }}>Tokens Out</th>
                    <th style={thStyle}>Updated</th>
                    <th style={{ ...thStyle, width: '56px' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((s) => (
                    <tr key={s.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ ...tdStyle, maxWidth: '36px', padding: '8px 4px 8px 12px' }}>
                        {/* Checkbox for Select Row */}
                        <input
                          type="checkbox"
                          checked={selectedIds.has(s.id)}
                          onChange={() => toggleSelect(s.id)}
                          style={{ cursor: 'pointer' }}
                        />
                      </td>
                      <td style={{ ...tdStyle, maxWidth: '280px', fontFamily: 'monospace', fontSize: '0.75rem' }}>
                        <span
                          style={{ cursor: 'pointer' }}
                          title="Double-click to copy"
                          onClick={() => toggleExpand(s)}
                          onDoubleClick={() => { navigator.clipboard.writeText(s.id) }}
                        >
                          {s.id}
                        </span>
                      </td>
                      <td style={tdStyle}>
                        <span title={s.id} style={{ cursor: 'pointer' }} onClick={() => toggleExpand(s)}>
                          {s.title}
                        </span>
                      </td>
                      <td style={tdStyle}>{parseModel(s.model)}</td>
                      <td style={{ ...tdStyle, textAlign: 'right' }}>{formatCost(s.cost)}</td>
                      <td style={{ ...tdStyle, textAlign: 'right' }}>{formatTokens(s.tokensInput)}</td>
                      <td style={{ ...tdStyle, textAlign: 'right' }}>{formatTokens(s.tokensOutput)}</td>
                      <td style={tdStyle}>{formatDate(s.timeUpdated)}</td>
                      <td style={{ ...tdStyle, maxWidth: '60px' }}>
                        {/* Icon for Expand Messages */}
                        <svg
                          width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                          strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                          style={{ cursor: 'pointer', opacity: 0.5 }}
                          onClick={() => toggleExpand(s)}
                        >
                          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                        </svg>
                        {/* Icon for Delete Session */}
                        <Trash2
                          size={14}
                          style={{
                            cursor: 'pointer',
                            opacity: confirmDeleteId === s.id ? 1 : 0.4,
                            color: confirmDeleteId === s.id ? '#ef4444' : undefined,
                            marginLeft: '6px',
                          }}
                          onClick={() => handleDelete(s.id)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          {expandedId && (
            // Card for  Messages
            <Card style={{ marginTop: '12px' }}>
              {/* Card for  Messages */}
              <CardContent style={{ padding: '16px' }}>
                <h3 style={{ fontWeight: 600, marginBottom: '8px' }}>
                  Messages for {sessions.find((s) => s.id === expandedId)?.title}
                </h3>
                {loadingMessages ? (
                  <Loader2 style={{ animation: 'spin 1s linear infinite' }} size={20} />
                ) : (
                  <div style={{ maxHeight: '400px', overflow: 'auto', fontSize: '0.8rem' }}>
                    {messages.map((m) => (
                      <div key={m.id} style={{ padding: '6px 0', borderBottom: '1px solid #f3f4f6' }}>
                        <span style={{ fontWeight: 600 }}>[{m.type}]</span>{' '}
                        <span style={{ color: '#6b7280' }}>#{m.seq}</span>{' '}
                        {m.data.length > 200 ? m.data.slice(0, 200) + '...' : m.data}
                      </div>
                    ))}
                    {messages.length === 0 && (
                      <span style={{ color: '#6b7280' }}>No messages</span>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  )
}

function StatsCard({ label, value }: { label: string; value: string }) {
  return (
    // Card for  Stats
    <Card>
      {/* Card for  Stats */}
      <CardContent style={{ padding: '12px', textAlign: 'center' }}>
        <div style={{ fontSize: '0.75rem', color: '#6b7280', textTransform: 'uppercase' }}>{label}</div>
        <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>{value}</div>
      </CardContent>
    </Card>
  )
}

const thStyle: React.CSSProperties = {
  padding: '8px 12px',
  textAlign: 'left',
  fontSize: '0.75rem',
  fontWeight: 600,
  color: '#6b7280',
  textTransform: 'uppercase',
}

const tdStyle: React.CSSProperties = {
  padding: '8px 12px',
  maxWidth: '250px',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
}

function pageBtnStyle(disabled: boolean): React.CSSProperties {
  return {
    padding: '6px 16px',
    border: '1px solid #d1d5db',
    borderRadius: '6px',
    backgroundColor: disabled ? '#f3f4f6' : '#fff',
    color: disabled ? '#9ca3af' : '#111827',
    cursor: disabled ? 'default' : 'pointer',
    fontSize: '0.875rem',
  }
}
//#endregion
