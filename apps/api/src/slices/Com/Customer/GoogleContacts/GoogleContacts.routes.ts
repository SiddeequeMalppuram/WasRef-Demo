//#region src/slices/Com/Customer/GoogleContacts/GoogleContacts.routes.ts
/**
 * Google Contacts import routes — mounted at /api/com-customers/google.
 *
 * Flow:
 *   1. POST   /session           → app gets { state, authUrl }
 *   2. GET    /callback?code&state → Google redirects here (public), token stored
 *   3. GET    /session/:state    → app polls; 'ready' returns the mapped contacts
 *   4. POST   /import            → creates the selected customers, clears the session
 *   5. DELETE /session/:state    → user cancels; token revoked
 *
 * CSV alternative (no Google Cloud project needed):
 *   POST     /csv                → parse an exported Google CSV into the same drafts
 *
 * Both transports share the mapping and the duplicate check; `/import` works with
 * or without a session, so the CSV path reuses it unchanged.
 *
 * Hierarchy:
 *   Helpers  → getRedirectUri, randomState, renderCallbackPage
 *   Routes   → session (start/poll/cancel) · callback (public) · import
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { Hono, type Context } from 'hono'
import { randomUUID } from 'node:crypto'

import { cacheStrategies } from '../../../../middleware/cache.js'
import { metrics } from '../../../../telemetry/metrics.js'
import { authMiddleware } from '../../../../utils/auth.middleware.js'
import { readEnv, requireEnv } from '../../../../utils/env.js'

import type { ApiResponse } from '../../../Abstracts/Aib.types.js'
import type {
  GoogleCustomerCandidate,
  GoogleCustomerCreateInput,
  GoogleCustomerCreateResult,
  GoogleCustomerLinkInput,
  GoogleCustomerPullInput,
  GoogleCustomerPullResult,
  GoogleCustomerPushInput,
  GoogleCustomerPushResult,
  GoogleCustomerSyncInput,
  GoogleCustomerSyncResult,
  GoogleContactDraft,
  GoogleCsvInput,
  GoogleImportInput,
  GoogleImportResult,
  GoogleSessionStartResult,
  GoogleSessionStateDTO,
} from './GoogleContacts.types.js'
import { csvRowsToPeople, parseCsv } from './GoogleContacts.csv.js'
import {
  annotateDuplicates,
  buildGoogleAuthUrl,
  createCustomerFromGoogleContact,
  createImportSession,
  deleteGoogleContact,
  deleteImportSession,
  exchangeGoogleCode,
  getImportSession,
  importSelectedContacts,
  linkCustomerToGoogle,
  listGoogleConnections,
  listGoogleContactsForCustomers,
  loadCustomerMatchIndex,
  mapGooglePerson,
  markImportSessionError,
  markImportSessionReady,
  pullCustomerFromGoogle,
  purgeExpiredImportSessions,
  pushCustomerToGoogle,
  revokeGoogleToken,
  syncCustomersWithGoogle,
  unlinkCustomerFromGoogle,
  updateGoogleContactDetails,
} from './GoogleContacts.handlers.js'

// -------------------------------------------------------------------------------
// -- Helpers --------------------------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * Absolute callback URL. Must match the redirect URI registered on the Google
 * OAuth client byte-for-byte, so it is derived from API_PUBLIC_URL.
 */
function getRedirectUri(c: Context): string {
  const configured = readEnv(c, 'API_PUBLIC_URL')
  const base = configured || `http://localhost:${process.env.PORT ?? 5555}`
  return `${base.replace(/\/+$/, '')}/api/com-customers/google/callback`
}

/** Random, single-use OAuth state value. */
function randomState(): string {
  return randomUUID().replace(/-/g, '')
}

/** Minimal HTML the Custom Tab shows once Google redirects back. */
function renderCallbackPage(ok: boolean, message: string): string {
  const safeMessage = message
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

  const title = ok ? 'Google Contacts connected' : 'Google Contacts import failed'
  const accent = ok ? '#059669' : '#dc2626'
  const instruction = ok
    ? 'Close this tab and return to WasRef to choose the contacts you want to add.'
    : 'Close this tab and try again from the customer screen.'

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title}</title>
  <style>
    body { margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center;
           background:#1E293B; color:#f8fafc;
           font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; padding:24px; }
    .card { max-width:420px; width:100%; background:#0f172a; border:1px solid #334155;
            border-radius:16px; padding:28px; text-align:center; }
    .dot { width:56px; height:56px; border-radius:50%; margin:0 auto 18px;
           background:${accent}22; border:2px solid ${accent}; display:flex;
           align-items:center; justify-content:center; font-size:28px; color:${accent}; }
    h1 { font-size:18px; margin:0 0 10px; }
    p { margin:0; font-size:14px; line-height:1.5; color:#cbd5e1; }
  </style>
</head>
<body>
  <div class="card">
    <div class="dot">${ok ? '&#10003;' : '!'}</div>
    <h1>${title}</h1>
    <p>${safeMessage}</p>
    <p style="margin-top:14px">${instruction}</p>
  </div>
</body>
</html>`
}

// -------------------------------------------------------------------------------
// -- Router ---------------------------------------------------------------------
// -------------------------------------------------------------------------------

export const googleContactsRouter = new Hono()

// POST /api/com-customers/google/session - Start an import (returns the consent URL)
googleContactsRouter.post('/session', cacheStrategies.noCache, authMiddleware, async (c) => {
  try {
    const clientId = requireEnv(c, 'GOOGLE_CLIENT_ID')
    requireEnv(c, 'GOOGLE_CLIENT_SECRET') // fail early, not on the callback

    await purgeExpiredImportSessions()

    const state = randomState()
    const idLogin = Number(c.get('userId' as never) ?? 0)
    const expiresAt = await createImportSession(state, idLogin)

    const authUrl = buildGoogleAuthUrl({
      clientId,
      redirectUri: getRedirectUri(c),
      state,
      loginHint: readEnv(c, 'GOOGLE_LOGIN_HINT') || undefined,
    })

    return c.json<ApiResponse<GoogleSessionStartResult>>({
      success: true,
      data: { state, authUrl, expiresAt },
    })
  } catch (error: any) {
    console.error('Error starting Google Contacts session:', error)
    return c.json<ApiResponse<GoogleSessionStartResult>>(
      { success: false, error: error?.message ?? 'Could not start the Google import' },
      500,
    )
  }
})

// GET /api/com-customers/google/callback - Public OAuth redirect target
googleContactsRouter.get('/callback', async (c) => {
  const state = c.req.query('state') ?? ''
  const code = c.req.query('code') ?? ''
  const oauthError = c.req.query('error') ?? ''

  if (!state) {
    return c.html(renderCallbackPage(false, 'Google did not return a session id.'), 400)
  }

  const session = await getImportSession(state)
  if (!session) {
    return c.html(renderCallbackPage(false, 'This import link has expired or was already used.'), 400)
  }

  if (oauthError) {
    await markImportSessionError(state, `Google returned: ${oauthError}`)
    return c.html(renderCallbackPage(false, `Google returned: ${oauthError}`), 400)
  }

  if (!code) {
    await markImportSessionError(state, 'Google did not return an authorization code.')
    return c.html(renderCallbackPage(false, 'Google did not return an authorization code.'), 400)
  }

  try {
    const accessToken = await exchangeGoogleCode({
      code,
      clientId: requireEnv(c, 'GOOGLE_CLIENT_ID'),
      clientSecret: requireEnv(c, 'GOOGLE_CLIENT_SECRET'),
      redirectUri: getRedirectUri(c),
    })
    await markImportSessionReady(state, accessToken)
    return c.html(renderCallbackPage(true, 'Your contacts can now be reviewed in the app.'))
  } catch (error: any) {
    const message = error?.message ?? 'Token exchange failed'
    console.error('Google Contacts callback failed:', error)
    await markImportSessionError(state, message)
    return c.html(renderCallbackPage(false, message), 400)
  }
})

// GET /api/com-customers/google/session/:state - Poll the session
googleContactsRouter.get('/session/:state', cacheStrategies.noCache, authMiddleware, async (c) => {
  const state = c.req.param('state')

  try {
    const session = await getImportSession(state)
    if (!session) {
      return c.json<ApiResponse<GoogleSessionStateDTO>>(
        { success: false, error: 'Import session not found or expired' },
        404,
      )
    }

    const userId = Number(c.get('userId' as never) ?? 0)
    if (session.idLogin && userId && session.idLogin !== userId) {
      return c.json<ApiResponse<GoogleSessionStateDTO>>(
        { success: false, error: 'Import session belongs to another user' },
        403,
      )
    }

    if (session.status === 'pending') {
      return c.json<ApiResponse<GoogleSessionStateDTO>>({
        success: true,
        data: { state: session.state, status: 'pending', expiresAt: session.expiresAt },
      })
    }

    if (session.status === 'error' || !session.accessToken) {
      return c.json<ApiResponse<GoogleSessionStateDTO>>({
        success: true,
        data: {
          state: session.state,
          status: 'error',
          expiresAt: session.expiresAt,
          error: session.errorMessage ?? 'Google authorization failed',
        },
      })
    }

    // ── ready: pull the contacts once and annotate duplicates ──
    let contacts: GoogleContactDraft[] = []
    try {
      const people = await listGoogleConnections(session.accessToken)
      const drafts = people
        .map((person) => mapGooglePerson(person))
        .filter((draft): draft is NonNullable<typeof draft> => draft !== null)
      const index = await loadCustomerMatchIndex()
      contacts = annotateDuplicates(drafts, index)
    } catch (error: any) {
      const message = error?.message ?? 'Could not read Google contacts'
      await markImportSessionError(state, message)
      return c.json<ApiResponse<GoogleSessionStateDTO>>({
        success: true,
        data: { state, status: 'error', expiresAt: session.expiresAt, error: message },
      })
    }

    return c.json<ApiResponse<GoogleSessionStateDTO>>({
      success: true,
      data: { state, status: 'ready', expiresAt: session.expiresAt, contacts },
    })
  } catch (error: any) {
    console.error('Error polling Google Contacts session:', error)
    return c.json<ApiResponse<GoogleSessionStateDTO>>(
      { success: false, error: error?.message ?? 'Could not read the import session' },
      500,
    )
  }
})

// POST /api/com-customers/google/csv - Parse an exported Google CSV into drafts
// Used when no Google Cloud project is configured: same preview, same dedupe.
googleContactsRouter.post('/csv', cacheStrategies.noCache, authMiddleware, async (c) => {
  let input: GoogleCsvInput
  try {
    input = await c.req.json<GoogleCsvInput>()
  } catch (parseErr: any) {
    return c.json<ApiResponse<GoogleContactDraft[]>>(
      { success: false, error: `Invalid JSON body: ${parseErr.message}` },
      400,
    )
  }

  const csv = typeof input?.csv === 'string' ? input.csv : ''
  if (!csv.trim()) {
    return c.json<ApiResponse<GoogleContactDraft[]>>(
      { success: false, error: 'csv is required' },
      400,
    )
  }

  try {
    const rows = parseCsv(csv)
    const drafts = csvRowsToPeople(rows)
      .map((person) => mapGooglePerson(person))
      .filter((draft): draft is NonNullable<typeof draft> => draft !== null)

    if (drafts.length === 0) {
      return c.json<ApiResponse<GoogleContactDraft[]>>(
        {
          success: false,
          error: 'No contacts found. Export with contacts.google.com → Export → Google CSV.',
        },
        400,
      )
    }

    const index = await loadCustomerMatchIndex()
    return c.json<ApiResponse<GoogleContactDraft[]>>({
      success: true,
      data: annotateDuplicates(drafts, index),
    })
  } catch (error: any) {
    console.error('Error parsing Google Contacts CSV:', error)
    return c.json<ApiResponse<GoogleContactDraft[]>>(
      { success: false, error: error?.message ?? 'Could not read the CSV file' },
      500,
    )
  }
})

// POST /api/com-customers/google/import - Create the selected customers
googleContactsRouter.post('/import', cacheStrategies.noCache, authMiddleware, async (c) => {
  let input: GoogleImportInput
  try {
    input = await c.req.json<GoogleImportInput>()
  } catch (parseErr: any) {
    return c.json<ApiResponse<GoogleImportResult>>(
      { success: false, error: `Invalid JSON body: ${parseErr.message}` },
      400,
    )
  }

  if (!input?.state) {
    return c.json<ApiResponse<GoogleImportResult>>(
      { success: false, error: 'state is required' },
      400,
    )
  }
  if (!Array.isArray(input.contacts) || input.contacts.length === 0) {
    return c.json<ApiResponse<GoogleImportResult>>(
      { success: false, error: 'contacts must be a non-empty array' },
      400,
    )
  }

  try {
    // state is optional: the CSV path has no OAuth token to revoke
    const session = input.state ? await getImportSession(input.state) : null
    if (input.state && !session) {
      return c.json<ApiResponse<GoogleImportResult>>(
        { success: false, error: 'Import session not found or expired' },
        404,
      )
    }

    const result = await importSelectedContacts(input.contacts)

    if (session?.accessToken) await revokeGoogleToken(session.accessToken)
    if (input.state) await deleteImportSession(input.state)

    if (result.created > 0) metrics.customersCreated.inc(undefined, result.created)

    return c.json<ApiResponse<GoogleImportResult>>({ success: true, data: result }, 201)
  } catch (error: any) {
    console.error('Error importing Google contacts:', error)
    return c.json<ApiResponse<GoogleImportResult>>(
      { success: false, error: error?.message ?? 'Import failed' },
      500,
    )
  }
})

// -------------------------------------------------------------------------------
// -- Two-way sync routes: Com_Customer ⇄ Google Contact -------------------------
// -------------------------------------------------------------------------------

/**
 * Resolve the access token behind an OAuth session id.
 * Returns a response-ready error string instead of throwing so each route can
 * answer with its own generic type.
 */
async function resolveSessionToken(
  state: string,
  userId: number,
): Promise<{ accessToken: string } | { error: string; status: 400 | 403 | 404 }> {
  if (!state) return { error: 'state is required', status: 400 }

  const session = await getImportSession(state)
  if (!session) return { error: 'Google session not found or expired', status: 404 }
  if (session.idLogin && userId && session.idLogin !== userId) {
    return { error: 'Google session belongs to another user', status: 403 }
  }
  if (!session.accessToken) {
    return { error: 'Google authorization is still pending', status: 400 }
  }
  return { accessToken: session.accessToken }
}

/** Parse a positive integer id from a request body. */
function readId(value: unknown): number | null {
  const id = Number(value)
  return Number.isFinite(id) && id > 0 ? id : null
}

// POST /api/com-customers/google/customer/push - Customer → Google
googleContactsRouter.post('/customer/push', cacheStrategies.noCache, authMiddleware, async (c) => {
  let input: GoogleCustomerPushInput
  try {
    input = await c.req.json<GoogleCustomerPushInput>()
  } catch (parseErr: any) {
    return c.json<ApiResponse<GoogleCustomerPushResult>>(
      { success: false, error: `Invalid JSON body: ${parseErr.message}` },
      400,
    )
  }

  const idCustomer = readId(input?.idCustomer)
  if (!idCustomer) {
    return c.json<ApiResponse<GoogleCustomerPushResult>>(
      { success: false, error: 'idCustomer is required' },
      400,
    )
  }

  const token = await resolveSessionToken(input?.state, Number(c.get('userId' as never) ?? 0))
  if ('error' in token) {
    return c.json<ApiResponse<GoogleCustomerPushResult>>(
      { success: false, error: token.error },
      token.status,
    )
  }

  try {
    const result = await pushCustomerToGoogle(token.accessToken, idCustomer, {
      resourceName: input.resourceName,
      forceCreate: input.forceCreate,
    })
    return c.json<ApiResponse<GoogleCustomerPushResult>>({ success: true, data: result })
  } catch (error: any) {
    console.error('Error pushing customer to Google:', error)
    return c.json<ApiResponse<GoogleCustomerPushResult>>(
      { success: false, error: error?.message ?? 'Could not save the customer to Google' },
      500,
    )
  }
})

// POST /api/com-customers/google/customer/pull - Google → Customer
googleContactsRouter.post('/customer/pull', cacheStrategies.noCache, authMiddleware, async (c) => {
  let input: GoogleCustomerPullInput
  try {
    input = await c.req.json<GoogleCustomerPullInput>()
  } catch (parseErr: any) {
    return c.json<ApiResponse<GoogleCustomerPullResult>>(
      { success: false, error: `Invalid JSON body: ${parseErr.message}` },
      400,
    )
  }

  const idCustomer = readId(input?.idCustomer)
  if (!idCustomer) {
    return c.json<ApiResponse<GoogleCustomerPullResult>>(
      { success: false, error: 'idCustomer is required' },
      400,
    )
  }

  const token = await resolveSessionToken(input?.state, Number(c.get('userId' as never) ?? 0))
  if ('error' in token) {
    return c.json<ApiResponse<GoogleCustomerPullResult>>(
      { success: false, error: token.error },
      token.status,
    )
  }

  try {
    const result = await pullCustomerFromGoogle(token.accessToken, idCustomer)
    return c.json<ApiResponse<GoogleCustomerPullResult>>({ success: true, data: result })
  } catch (error: any) {
    console.error('Error pulling customer from Google:', error)
    return c.json<ApiResponse<GoogleCustomerPullResult>>(
      { success: false, error: error?.message ?? 'Could not read the customer from Google' },
      500,
    )
  }
})

// POST /api/com-customers/google/customer/link - Link an existing Google contact
googleContactsRouter.post('/customer/link', cacheStrategies.noCache, authMiddleware, async (c) => {
  let input: GoogleCustomerLinkInput
  try {
    input = await c.req.json<GoogleCustomerLinkInput>()
  } catch (parseErr: any) {
    return c.json<ApiResponse<GoogleCustomerPullResult>>(
      { success: false, error: `Invalid JSON body: ${parseErr.message}` },
      400,
    )
  }

  const idCustomer = readId(input?.idCustomer)
  const resourceName = String(input?.resourceName ?? '').trim()
  if (!idCustomer || !resourceName) {
    return c.json<ApiResponse<GoogleCustomerPullResult>>(
      { success: false, error: 'idCustomer and resourceName are required' },
      400,
    )
  }

  const token = await resolveSessionToken(input?.state, Number(c.get('userId' as never) ?? 0))
  if ('error' in token) {
    return c.json<ApiResponse<GoogleCustomerPullResult>>(
      { success: false, error: token.error },
      token.status,
    )
  }

  try {
    const result = await linkCustomerToGoogle(token.accessToken, idCustomer, resourceName)
    return c.json<ApiResponse<GoogleCustomerPullResult>>({ success: true, data: result })
  } catch (error: any) {
    console.error('Error linking customer to Google:', error)
    return c.json<ApiResponse<GoogleCustomerPullResult>>(
      { success: false, error: error?.message ?? 'Could not link the Google contact' },
      500,
    )
  }
})

// POST /api/com-customers/google/customer/unlink - Forget the Google link (no token)
googleContactsRouter.post('/customer/unlink', cacheStrategies.noCache, authMiddleware, async (c) => {
  let input: { idCustomer?: number }
  try {
    input = await c.req.json<{ idCustomer?: number }>()
  } catch (parseErr: any) {
    return c.json<ApiResponse<{ idCustomer: number }>>(
      { success: false, error: `Invalid JSON body: ${parseErr.message}` },
      400,
    )
  }

  const idCustomer = readId(input?.idCustomer)
  if (!idCustomer) {
    return c.json<ApiResponse<{ idCustomer: number }>>(
      { success: false, error: 'idCustomer is required' },
      400,
    )
  }

  try {
    await unlinkCustomerFromGoogle(idCustomer)
    return c.json<ApiResponse<{ idCustomer: number }>>({ success: true, data: { idCustomer } })
  } catch (error: any) {
    console.error('Error unlinking Google contact:', error)
    return c.json<ApiResponse<{ idCustomer: number }>>(
      { success: false, error: error?.message ?? 'Could not unlink the Google contact' },
      500,
    )
  }
})

// POST /api/com-customers/google/customer/create - Google contact → new customer
googleContactsRouter.post('/customer/create', cacheStrategies.noCache, authMiddleware, async (c) => {
  let input: GoogleCustomerCreateInput
  try {
    input = await c.req.json<GoogleCustomerCreateInput>()
  } catch (parseErr: any) {
    return c.json<ApiResponse<GoogleCustomerCreateResult>>(
      { success: false, error: `Invalid JSON body: ${parseErr.message}` },
      400,
    )
  }

  const resourceName = String(input?.resourceName ?? '').trim()
  if (!resourceName) {
    return c.json<ApiResponse<GoogleCustomerCreateResult>>(
      { success: false, error: 'resourceName is required' },
      400,
    )
  }

  const token = await resolveSessionToken(input?.state, Number(c.get('userId' as never) ?? 0))
  if ('error' in token) {
    return c.json<ApiResponse<GoogleCustomerCreateResult>>(
      { success: false, error: token.error },
      token.status,
    )
  }

  try {
    const result = await createCustomerFromGoogleContact(token.accessToken, resourceName, input?.overrides)
    return c.json<ApiResponse<GoogleCustomerCreateResult>>({ success: true, data: result }, result.created ? 201 : 200)
  } catch (error: any) {
    console.error('Error creating customer from Google contact:', error)
    return c.json<ApiResponse<GoogleCustomerCreateResult>>(
      { success: false, error: error?.message ?? 'Could not create the customer' },
      500,
    )
  }
})

// POST /api/com-customers/google/contact/update - edit a Google contact from the picker
googleContactsRouter.post('/contact/update', cacheStrategies.noCache, authMiddleware, async (c) => {
  let input: {
    state?: string
    resourceName?: string
    displayName?: string
    phones?: string[]
    etag?: string | null
  }
  try {
    input = await c.req.json()
  } catch (parseErr: any) {
    return c.json<ApiResponse<{ resourceName: string; displayName: string }>>(
      { success: false, error: `Invalid JSON body: ${parseErr.message}` },
      400,
    )
  }

  const resourceName = String(input?.resourceName ?? '').trim()
  const displayName = String(input?.displayName ?? '').trim()
  if (!resourceName || !displayName) {
    return c.json<ApiResponse<{ resourceName: string; displayName: string }>>(
      { success: false, error: 'resourceName and displayName are required' },
      400,
    )
  }

  const token = await resolveSessionToken(input?.state, Number(c.get('userId' as never) ?? 0))
  if ('error' in token) {
    return c.json<ApiResponse<{ resourceName: string; displayName: string }>>(
      { success: false, error: token.error },
      token.status,
    )
  }

  try {
    const updated = await updateGoogleContactDetails(token.accessToken, {
      resourceName,
      displayName,
      phones: Array.isArray(input?.phones)
        ? input.phones.map((phone) => String(phone ?? '').trim()).filter(Boolean)
        : [],
      etag: input?.etag ?? null,
    })
    return c.json<ApiResponse<{ resourceName: string; displayName: string }>>({
      success: true,
      data: { resourceName: updated.resourceName, displayName: updated.displayName },
    })
  } catch (error: any) {
    console.error('Error updating Google contact:', error)
    return c.json<ApiResponse<{ resourceName: string; displayName: string }>>(
      { success: false, error: error?.message ?? 'Could not update the Google contact' },
      500,
    )
  }
})

// POST /api/com-customers/google/contact/delete - delete a Google contact from the picker
googleContactsRouter.post('/contact/delete', cacheStrategies.noCache, authMiddleware, async (c) => {
  let input: { state?: string; resourceName?: string }
  try {
    input = await c.req.json()
  } catch (parseErr: any) {
    return c.json<ApiResponse<{ resourceName: string }>>(
      { success: false, error: `Invalid JSON body: ${parseErr.message}` },
      400,
    )
  }

  const resourceName = String(input?.resourceName ?? '').trim()
  if (!resourceName) {
    return c.json<ApiResponse<{ resourceName: string }>>(
      { success: false, error: 'resourceName is required' },
      400,
    )
  }

  const token = await resolveSessionToken(input?.state, Number(c.get('userId' as never) ?? 0))
  if ('error' in token) {
    return c.json<ApiResponse<{ resourceName: string }>>(
      { success: false, error: token.error },
      token.status,
    )
  }

  try {
    await deleteGoogleContact(token.accessToken, resourceName)
    return c.json<ApiResponse<{ resourceName: string }>>({ success: true, data: { resourceName } })
  } catch (error: any) {
    console.error('Error deleting Google contact:', error)
    return c.json<ApiResponse<{ resourceName: string }>>(
      { success: false, error: error?.message ?? 'Could not delete the Google contact' },
      500,
    )
  }
})

// POST /api/com-customers/google/sync - Sync the customers that are linked
googleContactsRouter.post('/sync', cacheStrategies.noCache, authMiddleware, async (c) => {
  let input: GoogleCustomerSyncInput
  try {
    input = await c.req.json<GoogleCustomerSyncInput>()
  } catch (parseErr: any) {
    return c.json<ApiResponse<GoogleCustomerSyncResult>>(
      { success: false, error: `Invalid JSON body: ${parseErr.message}` },
      400,
    )
  }

  const token = await resolveSessionToken(input?.state, Number(c.get('userId' as never) ?? 0))
  if ('error' in token) {
    return c.json<ApiResponse<GoogleCustomerSyncResult>>(
      { success: false, error: token.error },
      token.status,
    )
  }

  try {
    const result = await syncCustomersWithGoogle(token.accessToken, readId(input?.idCustomer) ?? undefined)
    return c.json<ApiResponse<GoogleCustomerSyncResult>>({ success: true, data: result })
  } catch (error: any) {
    console.error('Error syncing customers with Google:', error)
    return c.json<ApiResponse<GoogleCustomerSyncResult>>(
      { success: false, error: error?.message ?? 'Could not sync the customers with Google' },
      500,
    )
  }
})

// GET /api/com-customers/google/customer/list?state=&query= - Google contacts + link state
googleContactsRouter.get('/customer/list', cacheStrategies.noCache, authMiddleware, async (c) => {
  const state = c.req.query('state') ?? ''
  const query = (c.req.query('query') ?? '').trim()

  const token = await resolveSessionToken(state, Number(c.get('userId' as never) ?? 0))
  if ('error' in token) {
    return c.json<ApiResponse<GoogleCustomerCandidate[]>>(
      { success: false, error: token.error },
      token.status,
    )
  }

  try {
    const candidates = await listGoogleContactsForCustomers(token.accessToken, query || undefined)
    return c.json<ApiResponse<GoogleCustomerCandidate[]>>({ success: true, data: candidates })
  } catch (error: any) {
    console.error('Error listing Google contacts:', error)
    return c.json<ApiResponse<GoogleCustomerCandidate[]>>(
      { success: false, error: error?.message ?? 'Could not read Google contacts' },
      500,
    )
  }
})

// DELETE /api/com-customers/google/session/:state - Cancel the import
googleContactsRouter.delete('/session/:state', cacheStrategies.noCache, authMiddleware, async (c) => {
  const state = c.req.param('state')

  try {
    const session = await getImportSession(state)
    if (session?.accessToken) await revokeGoogleToken(session.accessToken)
    await deleteImportSession(state)
    return c.json<ApiResponse<{ state: string }>>({ success: true, data: { state } })
  } catch (error: any) {
    console.error('Error cancelling Google Contacts session:', error)
    return c.json<ApiResponse<{ state: string }>>(
      { success: false, error: error?.message ?? 'Could not cancel the import' },
      500,
    )
  }
})
