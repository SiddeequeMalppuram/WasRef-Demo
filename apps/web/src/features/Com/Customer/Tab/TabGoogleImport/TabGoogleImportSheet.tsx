//#region web/src/features/Com/Customer/Tab/TabGoogleImport/TabGoogleImportSheet.tsx
/**
 * TabGoogleImportSheet — "Import from Google Contacts" flow for the mobile customer page.
 *
 * Why a server redirect instead of an in-app Google sign-in: Google blocks its
 * OAuth pages inside an embedded WebView, and a native PKCE client would need a
 * SHA-1 registration per signing key. The app therefore opens the API's consent
 * URL in a Custom Tab (Capacitor Browser), while the API holds the client secret,
 * exchanges the code on its public callback route, and hands the contacts back
 * through a short-lived session row the sheet polls.
 *
 * Hierarchy:
 *   Sheet root (bottom, full-screen)
 *     ├─ Header          → title + Close
 *     ├─ Idle            → explanation + "Sign in with Google" button + CSV file picker
 *     ├─ Waiting         → spinner + "Waiting for Google…" + Cancel
 *     ├─ Preview         → search + select-all + contact rows (duplicate badge)
 *     ├─ Done            → created/skipped summary + Close
 *     └─ Footer          → Import N / Close
 *
 * Two transports, one preview:
 *   - Live People API  → server-side OAuth via a Custom Tab + polling (needs Google Cloud client)
 *   - CSV export       → the file from contacts.google.com → Export → Google CSV (no setup)
 *
 * Polling only runs while the WebView is in front (`appStateChange`): a request
 * fired behind the Custom Tab is answered by the API but never delivered, which
 * surfaces as a rejected fetch. Those transport blips are retried; only a real
 * API error or the attempt cap ends the session.
 *
 * States: idle → waiting → preview → done
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useEffect, useMemo, useRef, useState } from 'react'
import { App as CapApp } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { Download, FileUp, Loader2, Search, X } from 'lucide-react'

import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { isNativePlatform } from '@/core/lib/Aib.env'
import { formatPhone } from '@/lib/format'

import type { GoogleContactDraft, GoogleImportResult } from '../../Customer.types'
import {
  cancelGoogleImportSession,
  importGoogleContacts,
  pollGoogleImportSession,
  previewGoogleContactsCsv,
  startGoogleImportSession,
} from '../../Customer.api'
import {
  buildInitialSelection,
  contactKey,
  countSelected,
  describeError,
  filterForPreview,
  isTransientNetworkError,
  setAllSelected,
  sortForPreview,
  toImportItems,
  toggleSelection,
  type GoogleSelection,
} from './TabGoogleImport.utils'

// -------------------------------------------------------------------------------
// -- Types ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

type ImportPhase = 'idle' | 'waiting' | 'preview' | 'done'

interface TabGoogleImportSheetProps {
  isOpen: boolean
  onClose: () => void
  /** Called after a successful import so the list can refresh and flash a message. */
  onImported: (result: GoogleImportResult) => void
}

// Poll interval while the consent tab is open. The hard stop matches the API's
// 15-minute session TTL (SESSION_TTL_SECONDS) — only foreground polls are counted,
// so a slow Google sign-in (2FA, account picker) is never cut short.
const POLL_INTERVAL_MS = 2000
const POLL_MAX_ATTEMPTS = 450

// A poll fired while the app is backgrounded (the Custom Tab owns the screen) is
// answered by the API but never delivered to the paused WebView, so the fetch
// rejects with "Failed to fetch". Those blips are transient — retry them instead
// of tearing the whole flow down.
const POLL_MAX_NETWORK_FAILURES = 6

// -------------------------------------------------------------------------------
// -- TabGoogleImportSheet --------------------------------------------------------
// -------------------------------------------------------------------------------

export function TabGoogleImportSheet({ isOpen, onClose, onImported }: TabGoogleImportSheetProps) {
  // -----------------------------------------------------------------------------
  // -- Local state ---------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const [phase, setPhase] = useState<ImportPhase>('idle')
  const [contacts, setContacts] = useState<GoogleContactDraft[]>([])
  const [selection, setSelection] = useState<GoogleSelection>({})
  const [result, setResult] = useState<GoogleImportResult | null>(null)
  const [search, setSearch] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)
  const [parsingCsv, setParsingCsv] = useState(false)

  // Current OAuth session id (null once consumed/cancelled)
  const stateRef = useRef<string | null>(null)
  // setInterval handle for polling
  const timerRef = useRef<number | null>(null)
  // Attempt counter so polling always stops
  const attemptsRef = useRef(0)
  // Consecutive transport failures — cleared by any successful poll
  const networkFailuresRef = useRef(0)
  // Whether the WebView is in front; a request sent while it is paused never lands
  const appActiveRef = useRef(true)
  // Hidden file input for the CSV fallback
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  // -----------------------------------------------------------------------------
  // -- Polling helpers -----------------------------------------------------------
  // -----------------------------------------------------------------------------

  const stopPolling = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
    attemptsRef.current = 0
    networkFailuresRef.current = 0
  }

  /** Close the Custom Tab — no-op on the web build. */
  const closeConsentTab = () => {
    if (isNativePlatform()) {
      void Browser.close().catch(() => undefined)
    }
  }

  /** Give up on the current session and drop the user back on the idle screen. */
  const abandonSession = (message: string) => {
    stopPolling()
    setError(message)
    setPhase('idle')
    closeConsentTab()
  }

  /**
   * One poll: pending → keep waiting, ready → preview, error → back to idle.
   * Transport failures are retried (POLL_MAX_NETWORK_FAILURES) so a blip caused
   * by the app going to the background never loses the session.
   */
  const pollOnce = async (state: string) => {
    // Never fire while the Custom Tab owns the screen — the API would answer a
    // request the paused WebView can no longer receive.
    if (!appActiveRef.current) return

    attemptsRef.current += 1
    if (attemptsRef.current > POLL_MAX_ATTEMPTS) {
      abandonSession('Timed out waiting for Google. Please try again.')
      return
    }

    try {
      const session = await pollGoogleImportSession(state)
      networkFailuresRef.current = 0

      if (session.status === 'ready') {
        stopPolling()
        const list = session.contacts ?? []
        setContacts(list)
        setSelection(buildInitialSelection(list))
        setPhase('preview')
        closeConsentTab()
        return
      }

      if (session.status === 'error') {
        abandonSession(session.error ?? 'Google authorization failed')
      }
    } catch (err) {
      // Transient transport failure → keep the session alive and try again
      if (
        isTransientNetworkError(err) &&
        networkFailuresRef.current + 1 < POLL_MAX_NETWORK_FAILURES
      ) {
        networkFailuresRef.current += 1
        return
      }
      // Session expired / cancelled server-side — stop and explain
      abandonSession(describeError(err, 'Could not read the import session'))
    }
  }

  // -----------------------------------------------------------------------------
  // -- Effects: start/stop polling with the sheet --------------------------------
  // -----------------------------------------------------------------------------

  useEffect(() => {
    if (!isOpen) {
      stopPolling()
      stateRef.current = null
      setPhase('idle')
      setContacts([])
      setSelection({})
      setResult(null)
      setSearch('')
      setError(null)
      setImporting(false)
      setParsingCsv(false)
    }
  }, [isOpen])

  // Poll immediately when the Custom Tab closes (the user came back early)
  useEffect(() => {
    if (!isNativePlatform()) return
    let remove: (() => void) | undefined

    Browser.addListener('browserFinished', () => {
      const state = stateRef.current
      if (state) void pollOnce(state)
    })
      .then((handle) => {
        remove = () => void handle.remove()
      })
      .catch(() => undefined)

    return () => remove?.()
    // pollOnce is stable enough: it only touches refs and state setters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Track foreground/background so the loop only asks the API while the WebView
  // can receive the answer, then catch up the moment the user returns.
  useEffect(() => {
    let remove: (() => void) | undefined

    CapApp.addListener('appStateChange', ({ isActive }) => {
      appActiveRef.current = isActive
      if (!isActive) return
      const state = stateRef.current
      if (state) void pollOnce(state)
    })
      .then((handle) => {
        remove = () => void handle.remove()
      })
      .catch(() => undefined)

    return () => remove?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Never leave a timer behind
  useEffect(() => stopPolling, [])

  // -----------------------------------------------------------------------------
  // -- Handlers ------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  /** Open Google's consent screen and start polling. */
  const handleStart = async () => {
    setError(null)
    setResult(null)
    setContacts([])
    setSelection({})
    setPhase('waiting')

    try {
      const session = await startGoogleImportSession()
      stateRef.current = session.state

      if (isNativePlatform()) {
        await Browser.open({ url: session.authUrl })
      } else {
        window.open(session.authUrl, '_blank', 'noopener,noreferrer')
      }

      stopPolling()
      timerRef.current = window.setInterval(() => {
        const state = stateRef.current
        if (state) void pollOnce(state)
      }, POLL_INTERVAL_MS)
    } catch (err) {
      const message = describeError(err, 'Could not start the Google import')
      // Gmail sign-in needs Google Cloud credentials on the API; without them the
      // CSV picker below is the working path, so say that instead of a raw error.
      setError(
        /is not configured/i.test(message)
          ? 'Gmail sign-in is not set up on this server yet. Use “Import a Google CSV file” below, or see docs/Google-Contacts-Import.md.'
          : message,
      )
      setPhase('idle')
    }
  }

  /** Create the selected customers. */
  const handleImport = async () => {
    const state = stateRef.current

    const items = toImportItems(contacts, selection)
    if (items.length === 0) return

    setImporting(true)
    setError(null)
    try {
      const imported = await importGoogleContacts(state, items)
      stateRef.current = null
      setResult(imported)
      setPhase('done')
      onImported(imported)
    } catch (err) {
      setError(describeError(err, 'Import failed'))
    } finally {
      setImporting(false)
    }
  }

  /**
   * CSV fallback — read the exported file client-side and let the API do the
   * parsing and duplicate detection, so both transports share one preview.
   */
  const handleCsvFile = async (file: File) => {
    setParsingCsv(true)
    setError(null)
    try {
      const csv = await file.text()
      const drafts = await previewGoogleContactsCsv(csv)
      stateRef.current = null
      setContacts(drafts)
      setSelection(buildInitialSelection(drafts))
      setSearch('')
      setPhase('preview')
    } catch (err) {
      setError(describeError(err, 'Could not read the CSV file'))
    } finally {
      setParsingCsv(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  /** Close the sheet, cancelling an unfinished session first. */
  const handleClose = () => {
    stopPolling()
    const state = stateRef.current
    stateRef.current = null
    if (state) {
      void cancelGoogleImportSession(state).catch(() => undefined)
    }
    closeConsentTab()
    onClose()
  }

  // -----------------------------------------------------------------------------
  // -- Derived rows --------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const previewRows = useMemo(
    () => filterForPreview(sortForPreview(contacts), search),
    [contacts, search],
  )

  const selectedCount = useMemo(() => countSelected(contacts, selection), [contacts, selection])
  const duplicateCount = useMemo(() => contacts.filter((c) => c.isDuplicate).length, [contacts])
  const selectedInView = useMemo(() => countSelected(previewRows, selection), [previewRows, selection])
  const allInViewSelected = previewRows.length > 0 && selectedInView === previewRows.length

  // -----------------------------------------------------------------------------
  // -- Render --------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  return (
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) handleClose() }}>
      {/* Sheet for  Google Contacts Import */}
      <SheetContent
        side="bottom"
        className="top-0 flex h-dvh max-h-none w-full flex-col gap-0 rounded-none border-0 p-0"
      >
        {/* ====================================================================== */}
        {/* Header — title + Close                                               */}
        {/* ====================================================================== */}

        <SheetHeader className="sticky top-0 z-10 border-b bg-background px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <SheetTitle className="min-w-0 truncate text-left text-base">
              Import Contacts
            </SheetTitle>
            {/* Button for Close */}
            <button
              onClick={handleClose}
              className="flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-md border bg-white text-gray-600 active:bg-gray-100"
              aria-label="Close Google import"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </SheetHeader>

        {/* ====================================================================== */}
        {/* Body — one section per phase                                          */}
        {/* ====================================================================== */}

        <div className="flex-1 overflow-y-auto px-3 py-3">
          {/* AibCard for  Error */}
          {error && (
            <div className="mb-3 rounded border border-red-200 bg-red-50 p-2 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* ── Idle: explain and start ─────────────────────────────────────── */}
          {phase === 'idle' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-700">
                <p className="mb-2 flex items-center gap-2 font-medium text-gray-900">
                  <Download className="h-4 w-4" />
                  Add customers from your Gmail contacts
                </p>
                <p>
                  Sign in with Google and WasRef reads your contacts (read-only). Nothing is
                  saved until you pick the contacts you want and tap Import.
                </p>
                <p className="mt-2 text-xs text-gray-500">
                  Customers that already exist are shown but left unchecked.
                </p>
              </div>

              {/* Button for Sign in with Google */}
              <button
                onClick={handleStart}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm active:bg-blue-700"
              >
                <Download className="h-5 w-5" />
                Sign in with Google
              </button>

              {/* Label for  Alternative import method */}
              <div className="flex items-center gap-2 pt-1">
                <span className="h-px flex-1 bg-gray-200" />
                <span className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
                  or
                </span>
                <span className="h-px flex-1 bg-gray-200" />
              </div>

              {/* Button for Import from CSV file */}
              <button
                onClick={() => {
                  setError(null)
                  fileInputRef.current?.click()
                }}
                disabled={parsingCsv}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-medium text-gray-700 active:bg-gray-100 disabled:opacity-50"
              >
                {parsingCsv ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <FileUp className="h-5 w-5" />
                )}
                {parsingCsv ? 'Reading file…' : 'Import a Google CSV file'}
              </button>

              {/* Input for  Google Contacts CSV file */}
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) void handleCsvFile(file)
                }}
              />

              {/* Label for  CSV export instructions */}
              <p className="px-1 text-[11px] leading-relaxed text-gray-500">
                No Google Cloud setup needed: open contacts.google.com, choose{' '}
                <span className="font-medium">Export → Google CSV</span>, then pick that file here.
              </p>
            </div>
          )}

          {/* ── Waiting: consent tab is open ────────────────────────────────── */}
          {phase === 'waiting' && (
            <div className="space-y-3">
              <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white px-4 py-10 text-center">
                <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
                {/* Label for  Waiting message */}
                <p className="mt-3 text-sm font-medium text-gray-900">Waiting for Google…</p>
                <p className="mt-1 text-xs text-gray-500">
                  Finish signing in on the Google page, then come back to this screen.
                </p>
              </div>

              {/* Button for Cancel */}
              <button
                onClick={handleClose}
                className="min-h-12 w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-medium text-gray-700 active:bg-gray-100"
              >
                Cancel
              </button>
            </div>
          )}

          {/* ── Preview: pick the contacts to create ────────────────────────── */}
          {phase === 'preview' && (
            <div className="space-y-2">
              {/* Input for  Search contacts */}
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <Input
                  placeholder="Search name, phone, email..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-10 pl-9"
                />
              </div>

              <div className="flex items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2">
                {/* Label for  Import summary */}
                <p className="min-w-0 truncate text-xs text-gray-600">
                  {contacts.length} contacts · {duplicateCount} already customers
                </p>
                {/* Button for Select all / Clear all */}
                <button
                  onClick={() => {
                    const next = allInViewSelected
                      ? setAllSelected(contacts, false)
                      : setAllSelected(contacts, true)
                    setSelection(next)
                  }}
                  className="shrink-0 rounded-md border border-gray-300 px-2 py-1 text-xs font-medium text-gray-700 active:bg-gray-100"
                >
                  {allInViewSelected ? 'Clear all' : 'Select all'}
                </button>
              </div>

              {previewRows.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-300 bg-white py-10 text-center text-sm text-gray-500">
                  No contacts match your search
                </div>
              ) : (
                <div className="space-y-1.5">
                  {previewRows.map((contact) => {
                    const key = contactKey(contact)
                    const checked = Boolean(selection[key])
                    const phones = [contact.phone1, contact.phone2]
                      .filter((phone): phone is string => Boolean(phone))
                      .map((phone) => formatPhone(phone))
                      .join(' · ')

                    return (
                      <div
                        key={key}
                        className={`flex items-start gap-2 rounded-xl border bg-white p-2.5 ${
                          contact.isDuplicate ? 'border-amber-300' : 'border-gray-200'
                        }`}
                      >
                        {/* Checkbox for  Contact selection */}
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(value) =>
                            setSelection((prev) => toggleSelection(prev, key, Boolean(value)))
                          }
                          className="mt-0.5"
                        />

                        <div className="min-w-0 flex-1">
                          {/* Label for  Contact name */}
                          <p className="truncate text-sm font-medium text-gray-900">
                            {contact.displayName}
                          </p>

                          {/* Label for  Contact phones */}
                          {phones && (
                            <p className="truncate text-xs text-gray-600" dir="ltr">
                              {phones}
                            </p>
                          )}

                          {/* Label for  Contact meta */}
                          <p className="truncate text-xs text-gray-500">
                            {[contact.city, contact.email, contact.country]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>

                          {/* Label for  Duplicate badge */}
                          {contact.isDuplicate && (
                            <p className="mt-1 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-800">
                              Already a customer
                              {contact.duplicateOfIdCustomer
                                ? ` #${contact.duplicateOfIdCustomer}`
                                : ''}
                            </p>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* ── Done: summary ───────────────────────────────────────────────── */}
          {phase === 'done' && result && (
            <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-center">
              {/* Label for  Import result */}
              <p className="text-base font-semibold text-green-800">
                {result.created} customer{result.created === 1 ? '' : 's'} added
              </p>
              <p className="mt-1 text-xs text-green-700">
                {result.skipped > 0
                  ? `${result.skipped} skipped (already existed)`
                  : 'No rows were skipped'}
              </p>
            </div>
          )}
        </div>

        {/* ====================================================================== */}
        {/* Footer — phase-specific primary action                                */}
        {/* ====================================================================== */}

        {phase === 'preview' && (
          <div className="sticky bottom-0 border-t bg-background px-3 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
            {/* Button for Import selected contacts */}
            <button
              onClick={handleImport}
              disabled={importing || selectedCount === 0}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm active:bg-blue-700 disabled:opacity-50"
            >
              {importing ? <Loader2 className="h-5 w-5 animate-spin" /> : <Download className="h-5 w-5" />}
              Import {selectedCount}
            </button>
          </div>
        )}

        {phase === 'done' && (
          <div className="sticky bottom-0 border-t bg-background px-3 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
            {/* Button for Done */}
            <button
              onClick={handleClose}
              className="min-h-12 w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white active:bg-blue-700"
            >
              Done
            </button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
