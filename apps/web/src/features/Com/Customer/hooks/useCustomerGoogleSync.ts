//#region web/src/features/Com/Customer/hooks/useCustomerGoogleSync.ts
/**
 * useCustomerGoogleSync — Google Contacts actions for ONE customer.
 *
 * The customer IS the Google contact (contact persons stay app-only), so every
 * action here maps Com_Customer ⇄ a single People API contact:
 *
 *   push     → create/update the Google contact
 *              GivenName  = FirstName + LastName
 *              FamilyName = '#' + IDCustomer
 *              Phones     = Phone1 + Phone2
 *   pull     → Google GivenName → FirstName, Google phones → Phone1/Phone2
 *   link     → attach this customer to an existing Google contact
 *   unlink   → forget the link (the Google contact itself is never deleted)
 *
 * Duplicate safety: `push` never blindly creates. The API matches by phone/name
 * first; several matches come back as `candidates` and the sheet asks the user
 * to pick one before anything is written.
 *
 * Hierarchy:
 *   State     → sessionPhase, busy, notice, candidates
 *   Actions   → push, pull, unlink, link
 *   Feedback  → notice (success/error), candidates prompt
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useCallback, useState } from 'react'

import type {
  ComCustomerDTO,
  GoogleContactCandidate,
  GoogleCustomerCandidate,
  GoogleCustomerCreateOverrides,
  GoogleCustomerCreateResult,
  GoogleCustomerPullResult,
  GoogleCustomerPushResult,
} from '../Customer.types'
import {
  createCustomerFromGoogleContact,
  deleteGoogleContact as apiDeleteGoogleContact,
  linkCustomerToGoogle as apiLinkCustomer,
  listGoogleContactsForCustomers,
  pullCustomerFromGoogle as apiPullCustomer,
  pushCustomerToGoogle as apiPushCustomer,
  unlinkCustomerFromGoogle as apiUnlinkCustomer,
  updateGoogleContactDetails as apiUpdateGoogleContact,
} from '../Customer.api'
import { describeError } from '../Customer.utils'
import { useGoogleSession, type GoogleSessionPhase } from './useGoogleSession'

// -------------------------------------------------------------------------------
// -- Types ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

/** Banner shown next to the customer form after a Google action. */
export interface GoogleCustomerNotice {
  kind: 'success' | 'error'
  text: string
}

/** Several Google contacts matched — the user must pick the right one. */
export interface GoogleCustomerCandidatePrompt {
  heading: string
  list: GoogleContactCandidate[]
}

/**
 * Outcome of pushing one customer to Google. The sheet renders its own banner from
 * `notice`; the Contacts picker has no banner, so it renders this instead.
 */
export type GooglePushCustomerOutcome =
  | { status: 'updated'; patch: Partial<ComCustomerDTO>; created: boolean }
  | { status: 'candidates'; candidates: GoogleContactCandidate[] }
  | { status: 'error'; text: string }

export interface UseCustomerGoogleSyncOptions {
  /** The saved customer this hook acts on (null in create mode). */
  customer: ComCustomerDTO | null
  /** Apply what the server wrote (link state + the fields it refreshed). */
  onCustomerUpdated: (patch: Partial<ComCustomerDTO>) => void
  /** Called after a new customer is created from a Google contact. */
  onCustomerCreated?: (result: GoogleCustomerCreateResult) => void
}

/**
 * Outcome of editing or deleting a Google contact from the picker. The picker
 * renders its own banner, so these return a value instead of only setting notice.
 */
export type GoogleContactOutcome =
  | { status: 'updated'; resourceName: string; displayName: string }
  | { status: 'deleted'; resourceName: string }
  | { status: 'error'; text: string }

export interface UseCustomerGoogleSyncResult {
  /** idle → no session · waiting → consent tab open · ready → token stored */
  sessionPhase: GoogleSessionPhase
  /** True while a Google action runs */
  busy: boolean
  /** Last result / failure, rendered as a banner by the sheet */
  notice: GoogleCustomerNotice | null
  clearNotice: () => void
  /** Present when a push found more than one matching Google contact */
  candidates: GoogleCustomerCandidatePrompt | null
  dismissCandidates: () => void
  push: () => Promise<void>
  /** Push a customer that is not the sheet's record (Contacts list row). */
  pushCustomer: (
    target: ComCustomerDTO,
    options?: { resourceName?: string },
  ) => Promise<GooglePushCustomerOutcome>
  /** Edit a listed Google contact (name + phones) — picker rows that are not customers. */
  updateContact: (
    target: GoogleContactCandidate,
    changes: { displayName: string; phones?: string[] },
  ) => Promise<GoogleContactOutcome>
  /** Delete a listed Google contact from the address book. */
  deleteContact: (target: GoogleContactCandidate) => Promise<GoogleContactOutcome>
  pull: () => Promise<void>
  unlink: () => Promise<void>
  link: (resourceName: string) => Promise<void>
  /** Read every Google contact (opens consent when no session is live). */
  loadGoogleContacts: (query?: string) => Promise<GoogleCustomerCandidate[]>
  /** Create a customer from a Google contact (optionally with staff-corrected fields). */
  createFromContact: (resourceName: string, overrides?: GoogleCustomerCreateOverrides) => Promise<GoogleCustomerCreateResult | null>
  cancelSession: () => void
}

// -------------------------------------------------------------------------------
// -- Helpers --------------------------------------------------------------------
// -------------------------------------------------------------------------------

/** Google rejected the stored token — the next action must re-consent. */
function isAuthExpired(message: string): boolean {
  return /authorization expired|refused the request|reconnect google/i.test(message)
}

/** Apply a pull result to the customer DTO the sheet holds. */
function pullPatch(result: GoogleCustomerPullResult): Partial<ComCustomerDTO> {
  return {
    firstname: result.firstname,
    lastname: result.lastname,
    phone1: result.phone1,
    phone2: result.phone2,
    googleResourceName: result.resourceName,
    googleETag: result.etag,
    googleSyncedAt: result.syncedAt,
    googleDirty: 0,
  }
}

/** Apply a push result to the customer DTO the sheet holds. */
function pushPatch(result: GoogleCustomerPushResult): Partial<ComCustomerDTO> {
  return {
    googleResourceName: result.resourceName,
    googleETag: result.etag,
    googleSyncedAt: result.syncedAt,
    googleDirty: 0,
  }
}

// -------------------------------------------------------------------------------
// -- useCustomerGoogleSync -------------------------------------------------------
// -------------------------------------------------------------------------------

export function useCustomerGoogleSync({
  customer,
  onCustomerUpdated,
  onCustomerCreated,
}: UseCustomerGoogleSyncOptions): UseCustomerGoogleSyncResult {
  const session = useGoogleSession()

  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<GoogleCustomerNotice | null>(null)
  const [candidates, setCandidates] = useState<GoogleCustomerCandidatePrompt | null>(null)

  /** Dismiss the banner (stable, so sheets can clear it from an effect). */
  const clearNotice = useCallback(() => setNotice(null), [])

  /** Record a failure, resetting the session when Google rejected the token. */
  const fail = useCallback(
    (err: unknown, fallback: string) => {
      const text = describeError(err, fallback)
      if (isAuthExpired(text)) session.reset()
      setNotice({ kind: 'error', text })
    },
    [session],
  )

  /** Shared guard: every action needs a saved customer. */
  const requireCustomer = useCallback((): ComCustomerDTO | null => {
    if (customer?.idCustomer) return customer
    setNotice({ kind: 'error', text: 'Save the customer first, then use Google Contacts.' })
    return null
  }, [customer])

  // -----------------------------------------------------------------------------
  // -- Actions -------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  /**
   * Push core shared by the sheet (`push`) and the Contacts list (`pushCustomer`).
   * Returns what happened so a caller without a notice banner (the picker) can
   * render its own feedback instead of relying on `notice`.
   */
  const runPush = useCallback(
    async (
      target: ComCustomerDTO,
      options?: { resourceName?: string },
    ): Promise<GooglePushCustomerOutcome> => {
      if (!target.firstname?.trim()) {
        const text = 'First Name is required to create a Google contact.'
        setNotice({ kind: 'error', text })
        return { status: 'error', text }
      }

      setBusy(true)
      setNotice(null)
      try {
        const result = await session.withSession((state) =>
          apiPushCustomer(state, target.idCustomer, options),
        )

        // Several Google contacts matched — nothing was written yet
        if (result.candidates?.length) {
          setCandidates({
            heading: `Choose the Google contact for ${target.customerName}`,
            list: result.candidates,
          })
          return { status: 'candidates', candidates: result.candidates }
        }

        return { status: 'updated', patch: pushPatch(result), created: result.created }
      } catch (err) {
        const text = describeError(err, 'Could not save the customer to Google')
        if (isAuthExpired(text)) session.reset()
        setNotice({ kind: 'error', text })
        return { status: 'error', text }
      } finally {
        setBusy(false)
      }
    },
    [session],
  )

  const push = useCallback(async () => {
    const target = requireCustomer()
    if (!target) return

    const outcome = await runPush(target)
    if (outcome.status !== 'updated') return

    onCustomerUpdated(outcome.patch)
    setNotice({
      kind: 'success',
      text: outcome.created
        ? `Created ${target.customerName} #${target.idCustomer} in Google Contacts`
        : `Updated ${target.customerName} #${target.idCustomer} in Google Contacts`,
    })
  }, [onCustomerUpdated, requireCustomer, runPush])

  /**
   * Push a listed customer — the Contacts picker sends the whole row, so the
   * caller applies `patch` to its own copy instead of the sheet's record.
   */
  const pushCustomer = useCallback(
    async (target: ComCustomerDTO, options?: { resourceName?: string }) => {
      const outcome = await runPush(target, options)
      if (outcome.status === 'updated') setCandidates(null)
      return outcome
    },
    [runPush],
  )

  /**
   * Edit a listed Google contact — the picker's rows are Google contacts, not
   * customers, so this writes straight to the address book (etag-guarded).
   */
  const updateContact = useCallback(
    async (
      target: GoogleContactCandidate,
      changes: { displayName: string; phones?: string[] },
    ): Promise<GoogleContactOutcome> => {
      setBusy(true)
      setNotice(null)
      try {
        const phones = changes.phones ?? [target.phone, target.phone2].filter(Boolean as never) as string[]
        const result = await session.withSession((state) =>
          apiUpdateGoogleContact(state, {
            resourceName: target.resourceName,
            displayName: changes.displayName.trim(),
            phones,
            etag: target.etag ?? null,
          }),
        )
        return {
          status: 'updated',
          resourceName: result.resourceName,
          displayName: result.displayName,
        }
      } catch (err) {
        const text = describeError(err, 'Could not update the Google contact')
        if (isAuthExpired(text)) session.reset()
        setNotice({ kind: 'error', text })
        return { status: 'error', text }
      } finally {
        setBusy(false)
      }
    },
    [session],
  )

  /** Delete a listed Google contact from the address book. */
  const deleteContact = useCallback(
    async (target: GoogleContactCandidate): Promise<GoogleContactOutcome> => {
      setBusy(true)
      setNotice(null)
      try {
        await session.withSession((state) => apiDeleteGoogleContact(state, target.resourceName))
        return { status: 'deleted', resourceName: target.resourceName }
      } catch (err) {
        const text = describeError(err, 'Could not delete the Google contact')
        if (isAuthExpired(text)) session.reset()
        setNotice({ kind: 'error', text })
        return { status: 'error', text }
      } finally {
        setBusy(false)
      }
    },
    [session],
  )

  const pull = useCallback(async () => {
    const target = requireCustomer()
    if (!target) return

    setBusy(true)
    setNotice(null)
    try {
      const result = await session.withSession((state) =>
        apiPullCustomer(state, target.idCustomer),
      )

      onCustomerUpdated(pullPatch(result))
      setNotice({
        kind: 'success',
        text: result.updated
          ? `Refreshed ${result.firstname || target.customerName} from Google`
          : `${result.firstname || target.customerName} is already up to date`,
      })
    } catch (err) {
      fail(err, 'Could not read the customer from Google')
    } finally {
      setBusy(false)
    }
  }, [fail, onCustomerUpdated, requireCustomer, session])

  const unlink = useCallback(async () => {
    const target = requireCustomer()
    if (!target) return

    setBusy(true)
    setNotice(null)
    try {
      // Plain database call — no Google token involved
      await apiUnlinkCustomer(target.idCustomer)
      onCustomerUpdated({
        googleResourceName: null,
        googleETag: null,
        googleSyncedAt: 0,
        googleDirty: 1,
      })
      setNotice({
        kind: 'success',
        text: `${target.customerName} is no longer linked to Google`,
      })
    } catch (err) {
      fail(err, 'Could not unlink the Google contact')
    } finally {
      setBusy(false)
    }
  }, [fail, onCustomerUpdated, requireCustomer])

  const link = useCallback(
    async (resourceName: string) => {
      const target = requireCustomer()
      if (!target) return

      setBusy(true)
      setNotice(null)
      try {
        const result = await session.withSession((state) =>
          apiLinkCustomer(state, target.idCustomer, resourceName),
        )
        onCustomerUpdated(pullPatch(result))
        setCandidates(null)
        setNotice({
          kind: 'success',
          text: `Linked to Google contact ${result.firstname}`,
        })
      } catch (err) {
        fail(err, 'Could not link the Google contact')
      } finally {
        setBusy(false)
      }
    },
    [fail, onCustomerUpdated, requireCustomer, session],
  )

  /** Read Google contacts — opens the consent tab when no session is live. */
  const loadGoogleContacts = useCallback(
    async (query?: string): Promise<GoogleCustomerCandidate[]> => {
      try {
        return await session.withSession((state) =>
          listGoogleContactsForCustomers(state, query),
        )
      } catch (err) {
        fail(err, 'Could not read Google contacts')
        throw err
      }
    },
    [fail, session],
  )

  /** Create a customer from a Google contact (Google → Com_Customer). */
  const createFromContact = useCallback(
    async (
      resourceName: string,
      overrides?: GoogleCustomerCreateOverrides,
    ): Promise<GoogleCustomerCreateResult | null> => {
      setBusy(true)
      setNotice(null)
      try {
        const result = await session.withSession((state) =>
          createCustomerFromGoogleContact(state, resourceName, overrides),
        )
        onCustomerCreated?.(result)
        setNotice({
          kind: 'success',
          text: result.created
            ? `Created customer ${result.customerName}`
            : `${result.customerName} was already a customer`,
        })
        return result
      } catch (err) {
        fail(err, 'Could not create the customer')
        return null
      } finally {
        setBusy(false)
      }
    },
    [fail, onCustomerCreated, session],
  )

  return {
    sessionPhase: session.phase,
    busy,
    notice,
    clearNotice,
    candidates,
    dismissCandidates: () => setCandidates(null),
    push,
    pushCustomer,
    updateContact,
    deleteContact,
    pull,
    unlink,
    link,
    loadGoogleContacts,
    createFromContact,
    cancelSession: session.cancel,
  }
}
