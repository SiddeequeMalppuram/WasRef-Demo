//#region web/src/features/Com/Customer/Tab/TabCustomerGoogle/TabCustomerGoogleSync.tsx
/**
 * TabCustomerGoogleSync — Google Contact UI shared by the mobile and desktop
 * customer editors, so both behave identically.
 *
 * The customer IS the Google contact:
 *   GivenName  = FirstName + LastName
 *   FamilyName = '#' + IDCustomer
 *   Phones     = Phone1 + Phone2
 *
 * Hierarchy:
 *   CustomerGoogleBadge     → linked / pending / new status chip
 *   CustomerGoogleActions   → Create / Refresh / Unlink icon actions
 *   GoogleContactsPicker    → full-screen contacts browser
 *     ├─ Header             → title + reload + close actions
 *     ├─ Filter row         → Both / Google Only / Google All / Customer Only / Customer All
 *     ├─ Search             → name / phone / customer ID query + Load or Search
 *     ├─ Count label        → mounted and filtered row totals
 *     └─ Results            → paged Google-customer or customer rows
 *
 * Every action is an ICON button (the user asked for Create as an icon).
 * The picker never owns OAuth — the parent passes an `onLoad` that already has
 * a Google session, so consent is asked once per sheet.
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Check,
  CloudDownload,
  CloudUpload,
  Copy,
  Loader2,
  Pencil,
  RefreshCw,
  Trash2,
  Unlink,
  UserPlus,
  Users,
  X,
} from 'lucide-react'

// Loaded on demand: TabCustomerSheet imports this file back, so a static import
// here would be a cycle and leave the app blank at boot.
const TabCustomerDuplicatesSheet = lazy(() =>
  import('./TabCustomerDuplicatesSheet').then((module) => ({ default: module.TabCustomerDuplicatesSheet })),
)

import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { AibTooltip } from '@/core/AibComponents/AibTooltip'

import type {
  ComCustomerDTO,
  GoogleContactCandidate,
  GoogleCustomerCandidate,
} from '../../Customer.types'
import type { GooglePushCustomerOutcome } from '../../hooks/useCustomerGoogleSync'
import { customerGoogleStatus, customerMatchesQuery, googleMatchedCustomerIds } from '../../Customer.utils'

/** A listed contact — the Google contact plus the customer it maps to, when known. */
export type GooglePickerCandidate = GoogleContactCandidate & { idCustomer?: number | null }

// -------------------------------------------------------------------------------
// -- Types: listed picker rows --------------------------------------------------
// -------------------------------------------------------------------------------

type ListedCandidate = GooglePickerCandidate

/**
 * Rows mounted at once. A full address book is ~4,000 contacts and each row is a
 * card with a tooltip; mounting them all freezes the WebView, so the list grows
 * by this many rows each time the sentinel at the bottom scrolls into view.
 */
const PAGE_SIZE = 50

// -------------------------------------------------------------------------------
// -- CustomerGoogleBadge ---------------------------------------------------------
// -------------------------------------------------------------------------------

interface CustomerGoogleBadgeProps {
  customer: ComCustomerDTO
}

/** Chip telling the user where this customer stands relative to Google. */
export function CustomerGoogleBadge({ customer }: CustomerGoogleBadgeProps) {
  const status = customerGoogleStatus(customer)

  const style =
    status === 'linked'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : status === 'pending'
        ? 'bg-amber-50 text-amber-800 border-amber-200'
        : 'bg-gray-50 text-gray-600 border-gray-200'

  const label =
    status === 'linked' ? 'Google' : status === 'pending' ? 'Google edits' : 'Not in Google'

  const hint =
    status === 'linked'
      ? 'In sync with Google Contacts'
      : status === 'pending'
        ? 'Edited in WasRef — tap Create to update Google'
        : 'Not linked yet — tap Create (cloud-up) to add it to Google Contacts'

  return (
    /* Tooltip for  Google link status (plain tap reveals — the chip has no action) */
    <AibTooltip label={hint} side="bottom" align="start" tapToShow>
      {/* Label for  Google link status */}
      <span className={`inline-block rounded border px-1.5 py-0.5 text-[11px] font-medium ${style}`}>
        {label}
      </span>
    </AibTooltip>
  )
}

// -------------------------------------------------------------------------------
// -- CustomerGoogleActions -------------------------------------------------------
// -------------------------------------------------------------------------------

interface CustomerGoogleActionsProps {
  customer: ComCustomerDTO
  /** True while a Google action runs */
  busy: boolean
  /** True while the consent tab is open */
  waiting: boolean
  disabled?: boolean
  /** Hide the Create button (used transiently while saving) */
  hideCreate?: boolean
  onPush: () => void
  onPull: () => void
  onUnlink: () => void
}

/**
 * Icon buttons for one customer.
 * `Create` (cloud-up) always works: it creates the Google contact the first time
 * and updates it afterwards. `Refresh` and `Unlink` appear once linked.
 */
export function CustomerGoogleActions({
  customer,
  busy,
  waiting,
  disabled,
  hideCreate,
  onPush,
  onPull,
  onUnlink,
}: CustomerGoogleActionsProps) {
  const linked = Boolean(customer.googleResourceName)
  const synced = customerGoogleStatus(customer) === 'linked'

  return (
    <div className="flex items-center gap-1">
      {/* Button for Create/Update in Google */}
      {!hideCreate && (
        /* Tooltip for  Create in Google */
        <AibTooltip
          align="end"
          label={
            linked
              ? 'Create / update Google contact with this name, #ID and phones'
              : 'Create a Google contact: name, #ID and both phones'
          }
        >
          <button
            onClick={onPush}
            disabled={disabled || busy}
            className="flex min-h-9 min-w-9 items-center justify-center rounded-md border border-blue-200 bg-blue-50 text-blue-700 active:bg-blue-100 disabled:opacity-50"
            aria-label={linked ? 'Update in Google Contacts' : 'Create in Google Contacts'}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CloudUpload className="h-4 w-4" />}
          </button>
        </AibTooltip>
      )}

      {/* Button for Refresh from Google — linked customers only */}
      {linked && (
        /* Tooltip for  Refresh from Google */
        <AibTooltip
          align="end"
          label={
            synced
              ? 'Refresh First Name and phones from Google'
              : 'Create first — Google has not seen your edits yet'
          }
        >
          <button
            onClick={onPull}
            disabled={disabled || busy || waiting || !synced}
            className="flex min-h-9 min-w-9 items-center justify-center rounded-md border border-emerald-200 bg-emerald-50 text-emerald-700 active:bg-emerald-100 disabled:opacity-50"
            aria-label="Refresh from Google Contacts"
          >
            <CloudDownload className="h-4 w-4" />
          </button>
        </AibTooltip>
      )}

      {/* Button for Unlink from Google — linked customers only */}
      {linked && (
        /* Tooltip for  Unlink from Google */
        <AibTooltip align="end" label="Unlink (the Google contact itself is not deleted)">
          <button
            onClick={onUnlink}
            disabled={disabled || busy}
            className="flex min-h-9 min-w-9 items-center justify-center rounded-md border border-gray-200 bg-white text-gray-600 active:bg-gray-100 disabled:opacity-50"
            aria-label="Unlink from Google Contacts"
          >
            <Unlink className="h-4 w-4" />
          </button>
        </AibTooltip>
      )}
    </div>
  )
}

// -------------------------------------------------------------------------------
// -- GoogleContactsPicker --------------------------------------------------------
// -------------------------------------------------------------------------------

interface GoogleContactsPickerProps {
  isOpen: boolean
  /** Heading override (e.g. "Choose the Google contact for …") */
  heading?: string
  /** Matches already known (from a multi-match push) */
  presetCandidates?: GoogleContactCandidate[]
  /** True while a create/link request runs */
  busy?: boolean
  /** Wording for the row action when it does not create/link (e.g. "fill this form"). */
  pickHint?: string
  /** Read the whole Google address book — the parent supplies the session-backed loader. */
  onLoad: (query?: string) => Promise<GoogleCustomerCandidate[]>
  /** Read every customer — the two customer-side filters list Com_Customer rows. */
  onLoadCustomers: () => Promise<ComCustomerDTO[]>
  /** Create a customer from (or link to) the chosen Google contact. */
  onPick: (candidate: GooglePickerCandidate) => void
  /** Open an existing customer (customer rows, and Google rows already matched). */
  onOpenCustomer?: (idCustomer: number) => void
  /**
   * Push one listed customer to Google (cloud-up icon on customer rows). Creates the
   * Google contact the first time and updates it afterwards; `resourceName` forces a
   * specific contact when several matched. Omit to hide the button — the customer
   * sheets have their own `CustomerGoogleActions` for that.
   */
  onPushCustomer?: (
    customer: ComCustomerDTO,
    resourceName?: string,
  ) => Promise<GooglePushCustomerOutcome | null>
  /**
   * Edit one Google contact in the address book (name + phones). Resolves true
   * when Google accepted the write. Omit to hide the pencil on Google rows.
   */
  onEditContact?: (
    candidate: GoogleContactCandidate,
    changes: { displayName: string; phones: string[] },
  ) => Promise<boolean>
  /** Delete one Google contact from the address book. Omit to hide the trash. */
  onDeleteContact?: (candidate: GoogleContactCandidate) => Promise<boolean>
  /**
   * "Add All" for the Google Only list: creates a customer for every listed
   * Google contact (one by one) and writes `#IDCustomer` back into each contact.
   * Omit to hide the button.
   */
  onAddAllContacts?: (
    candidates: GoogleContactCandidate[],
  ) => Promise<{
    added: number
    failed: number
    done: { resourceName: string; idCustomer: number }[]
  } | null>
  /** Progress of a running bulk add — renders "Adding n of m" plus Cancel. */
  addAllProgress?: { done: number; total: number } | null
  /** Ask the parent to stop the bulk add after the contact in flight. */
  onCancelAddAll?: () => void
  /**
   * "Delete Selected" — removes the ticked Google contacts from the address book
   * (one by one). Omit to hide the button.
   */
  onDeleteContacts?: (
    candidates: GoogleContactCandidate[],
  ) => Promise<{ deleted: number; failed: number; done: string[] } | null>
  /** Progress of a running bulk delete — renders "Deleting n of m" plus Cancel. */
  deleteProgress?: { done: number; total: number } | null
  /** Ask the parent to stop the bulk delete after the contact in flight. */
  onCancelDelete?: () => void
  /**
   * "Add Selected to Google" for customer rows — pushes each ticked customer to
   * Google Contacts one by one (creating or updating it, with `#IDCustomer`).
   * Omit to hide the customer checkboxes and the button.
   */
  onPushCustomers?: (
    customers: ComCustomerDTO[],
  ) => Promise<{ pushed: number; failed: number; done: number[] } | null>
  /** Progress of a running bulk push — renders "Pushing n of m" plus Cancel. */
  pushSelectedProgress?: { done: number; total: number } | null
  /** Ask the parent to stop the bulk push after the customer in flight. */
  onCancelPushSelected?: () => void
  /** Add an existing customer to a Work Order on double-tap. */
  onAddToWorkOrder?: (idCustomer: number) => void
  /**
   * A Google contact that was just created as a customer. The picker marks that row
   * with the new ID (so it leaves "Google Only" and shows `Customer #id`), which lets
   * the create flow stay on this list instead of closing it.
   */
  linkedCustomer?: { resourceName: string; idCustomer: number } | null
  onClose: () => void
}

/** Which list the filter buttons show. */
type PickerFilter = 'both' | 'googleOnly' | 'googleAll' | 'customerOnly' | 'customerAll'

/** True for filters that include Com_Customer rows. */
function isCustomerFilter(mode: PickerFilter): boolean {
  return mode === 'both' || mode === 'customerOnly' || mode === 'customerAll'
}

/** True for filters that include Google contact rows. */
function isGoogleFilter(mode: PickerFilter): boolean {
  return mode === 'both' || mode === 'googleOnly' || mode === 'googleAll'
}

/** Phones shown under a Google contact's name. */
function candidatePhones(candidate: GoogleContactCandidate): string {
  const phones = [candidate.phone, candidate.phone2].filter(Boolean)
  return phones.length > 0 ? phones.join(' · ') : candidate.email || '—'
}

/**
 * Customer name without any `#ID` tag. Rows created from a Google contact carry
 * the tag inside the stored name ("#4921, Imran …" / "Imran … #4921"), and the
 * ID is shown as its own chip now — so it must not appear twice.
 */
function customerDisplayName(customer: ComCustomerDTO): string {
  const raw = (customer.customerName || customer.firstname || '').trim()
  const cleaned = raw
    .replace(/#\d+/g, '')
    .replace(/^\s*#+\s*/, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s,|-]+|[\s,|-]+$/g, '')
  return cleaned || `Customer ${customer.idCustomer}`
}

/** Phones shown under a customer's name. */
function customerPhones(customer: ComCustomerDTO): string {
  const phones = [customer.phone1, customer.phone2].filter(Boolean)
  return phones.length > 0 ? phones.join(' · ') : customer.email || '—'
}

/** One rendered row — a Google contact or a customer, depending on the filter. */
type PickerRow =
  | { kind: 'google'; candidate: ListedCandidate }
  | { kind: 'customer'; customer: ComCustomerDTO; inGoogle: boolean }

/** List order: name A–Z / Z–A, phone, or customer ID ascending / descending. */
type SortMode = 'name' | 'nameDesc' | 'phone' | 'id' | 'idDesc'

/** Display name of a rendered row (Google contact or customer). */
function pickerRowName(row: PickerRow): string {
  return row.kind === 'google'
    ? row.candidate.displayName ?? ''
    : customerDisplayName(row.customer)
}

/** First number of a rendered row, digits only — the phone sort key. */
function pickerRowPhone(row: PickerRow): string {
  const raw = row.kind === 'google' ? row.candidate.phone : row.customer.phone1
  return (raw ?? '').replace(/\D/g, '')
}

/** Customer ID of a rendered row — null for a Google contact with no customer. */
function pickerRowId(row: PickerRow): number | null {
  const id = row.kind === 'google' ? row.candidate.idCustomer : row.customer.idCustomer
  return typeof id === 'number' && Number.isFinite(id) && id > 0 ? id : null
}

/** Sort a rendered list without mutating it. */
function sortPickerRows(rows: PickerRow[], mode: SortMode): PickerRow[] {
  const sorted = [...rows]
  if (mode === 'phone') {
    return sorted.sort((a, b) => pickerRowPhone(a).localeCompare(pickerRowPhone(b), undefined, { numeric: true }))
  }
  if (mode === 'id' || mode === 'idDesc') {
    // Customer ID, both directions; rows with no customer (plain Google
    // contacts) always stay at the bottom so the ID block stays readable.
    const direction = mode === 'idDesc' ? -1 : 1
    return sorted.sort((a, b) => {
      const left = pickerRowId(a)
      const right = pickerRowId(b)
      if (left === null && right === null) return 0
      if (left === null) return 1
      if (right === null) return -1
      return (left - right) * direction
    })
  }
  return sorted.sort((a, b) => {
    const result = pickerRowName(a).localeCompare(pickerRowName(b), undefined, { sensitivity: 'base' })
    return mode === 'nameDesc' ? -result : result
  })
}

/**
 * Browse Google contacts and customers.
 * Five filters:
 *   Both         → matching Google contacts and customers
 *   Google Only   → Google contacts that are not customers yet (free to create)
 *   Google All    → every Google contact
 *   Customer Only → customers that have no Google contact yet
 *   Customer All  → every customer
 * The sheet opens on "Google All". Customer filters load Com_Customer lazily and,
 * for Customer Only, need the full address book (Load) to know who is missing.
 * The "Showing N of M" label names its own denominator on purpose: the count
 * covers the rows the active filter can see, never the address book itself.
 * Load reads the whole address book (`all`), so nothing hides behind the API's
 * 200-contact preview cap.
 *
 * A full address book is ~4,000 rows, which is far too many to mount at once, so
 * the list mounts PAGE_SIZE rows and mounts another page every time the sentinel
 * at the bottom scrolls into view.
 */
export function GoogleContactsPicker({
  isOpen,
  heading,
  presetCandidates,
  busy,
  pickHint,
  onLoad,
  onLoadCustomers,
  onPick,
  onOpenCustomer,
  onPushCustomer,
  onEditContact,
  onDeleteContact,
  onAddAllContacts,
  addAllProgress,
  onCancelAddAll,
  onDeleteContacts,
  deleteProgress,
  onCancelDelete,
  onPushCustomers,
  pushSelectedProgress,
  onCancelPushSelected,
  onAddToWorkOrder,
  linkedCustomer,
  onClose,
}: GoogleContactsPickerProps) {
  // ---------------------------------------------------------------------------
  // -- Local state: query, results and paging ---------------------------------
  // ---------------------------------------------------------------------------

  const [query, setQuery] = useState('')
  const [results, setResults] = useState<ListedCandidate[]>(presetCandidates ?? [])
  // True only when `results` came from a Load with no search text — i.e. the list
  // covers the whole address book, which Customer Only needs to find the missing.
  const [resultsComplete, setResultsComplete] = useState(false)
  const [customers, setCustomers] = useState<ComCustomerDTO[]>([])
  const [customersLoaded, setCustomersLoaded] = useState(false)
  const [customersLoading, setCustomersLoading] = useState(false)
  // True while "Load" is fetching the address book.
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // List filter: Google contacts first (the sheet's original job), customers on demand.
  const [filterMode, setFilterMode] = useState<PickerFilter>('googleAll')
  // List order — name A–Z by default (the address book arrives in Google's order).
  const [sortMode, setSortMode] = useState<SortMode>('name')
  // Rows currently mounted — grows by PAGE_SIZE, reset whenever the list changes.
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  // Duplicate finder sheet (same phone / same name + city)
  const [dupesOpen, setDupesOpen] = useState(false)
  // Add-to-Google state: the row in flight, its result banner, and the chooser shown
  // when one customer matches several Google contacts (the API writes nothing then).
  const [pushingId, setPushingId] = useState<number | null>(null)
  const [pushNotice, setPushNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(null)
  const [pushStage, setPushStage] = useState<{
    customer: ComCustomerDTO
    candidates: GoogleContactCandidate[]
  } | null>(null)

  // Row editor for a Google contact (name + phones) + its delete confirmation.
  // Google rows only: the pencil/trash write to the address book, not to a customer.
  const [editingResource, setEditingResource] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editPhones, setEditPhones] = useState('')
  const [confirmDeleteResource, setConfirmDeleteResource] = useState<string | null>(null)
  const [contactRowBusy, setContactRowBusy] = useState<string | null>(null)
  const [contactNotice, setContactNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(null)
  // Double-tap guard for "Add All" — a single tap only arms nothing, it just hints.
  const addAllTapRef = useRef(0)
  // Same guard for the destructive "Delete Selected".
  const deleteTapRef = useRef(0)
  // Google rows ticked for "Add Selected" (resource names, survives re-filtering).
  const [selectedResources, setSelectedResources] = useState<string[]>([])
  // Customer rows ticked for "Add Selected to Google".
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<number[]>([])
  // Double-tap guard for the customer → Google push.
  const pushTapRef = useRef(0)
  // In-flight guard for the customer list (a ref, not state — see the loader effect).
  const customersRequest = useRef(false)
  const idTapRef = useRef<{ idCustomer: number; at: number } | null>(null)

  // ---------------------------------------------------------------------------
  // -- Handlers: customer ID double-tap and paging --------------------------------
  // ---------------------------------------------------------------------------

  const handleIdTap = (idCustomer: number) => {
    if (!onAddToWorkOrder) return
    const now = Date.now()
    const previous = idTapRef.current
    if (previous?.idCustomer === idCustomer && now - previous.at <= 350) {
      idTapRef.current = null
      onAddToWorkOrder(idCustomer)
      return
    }
    idTapRef.current = { idCustomer, at: now }
  }

  // ---------------------------------------------------------------------------
  // -- Handlers: add / update one customer in Google ---------------------------
  // ---------------------------------------------------------------------------

  /** Merge what the server wrote (link state) into one listed customer row. */
  const patchCustomer = (idCustomer: number, patch: Partial<ComCustomerDTO>) => {
    setCustomers((current) =>
      current.map((customer) =>
        customer.idCustomer === idCustomer ? { ...customer, ...patch } : customer,
      ),
    )
  }

  /**
   * Push one customer to Google. The parent owns the OAuth session, so it hands back
   * the outcome: `updated` (link state to merge), `candidates` (several Google
   * contacts matched — nothing was written, the user picks one) or `error`.
   * A successful push adds `GoogleResourceName`, so the row leaves "Customer Only".
   */
  const pushCustomer = async (customer: ComCustomerDTO, resourceName?: string) => {
    if (!onPushCustomer || pushingId !== null) return
    setPushingId(customer.idCustomer)
    setPushNotice(null)
    try {
      const outcome = await onPushCustomer(customer, resourceName)
      if (!outcome) return
      if (outcome.status === 'candidates') {
        setPushStage({ customer, candidates: outcome.candidates })
        return
      }
      if (outcome.status === 'error') {
        setPushNotice({ kind: 'error', text: outcome.text })
        return
      }
      patchCustomer(customer.idCustomer, outcome.patch)
      setPushStage(null)
      setPushNotice({
        kind: 'success',
        text: outcome.created
          ? `Added ${customer.customerName} #${customer.idCustomer} to Google Contacts`
          : `Updated ${customer.customerName} #${customer.idCustomer} in Google Contacts`,
      })
    } finally {
      setPushingId(null)
    }
  }

  // Sentinel at the bottom of the list — scrolling it into view mounts the next
  // page. A callback ref keeps one observer per mounted sentinel: whoever mounts
  // it (open, filter change, back from "all rows mounted") starts observing, and
  // the `visibleRows` slice caps the count, so nothing overgrows.
  const sentinelObserver = useRef<IntersectionObserver | null>(null)
  const sentinelRef = useCallback((node: HTMLDivElement | null) => {
    sentinelObserver.current?.disconnect()
    sentinelObserver.current = null
    if (!node) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleCount((count) => count + PAGE_SIZE)
        }
      },
      { rootMargin: '200px' },
    )
    observer.observe(node)
    sentinelObserver.current = observer
  }, [])

  // ---------------------------------------------------------------------------
  // -- Handlers: edit / delete one Google contact ------------------------------
  // ---------------------------------------------------------------------------

  /** Open the inline editor on a Google row, seeded with its current values. */
  const startContactEdit = (candidate: GoogleContactCandidate) => {
    setEditingResource(candidate.resourceName)
    setEditName(candidate.displayName)
    setEditPhones([candidate.phone, candidate.phone2].filter(Boolean).join(', '))
    setConfirmDeleteResource(null)
    setContactNotice(null)
  }

  const cancelContactEdit = () => {
    setEditingResource(null)
    setEditName('')
    setEditPhones('')
  }

  /** Save the inline edit — Google owns the row, so the list is patched in place. */
  const saveContactEdit = async (candidate: GoogleContactCandidate) => {
    if (!onEditContact) return
    const displayName = editName.trim()
    if (!displayName) {
      setContactNotice({ kind: 'error', text: 'A name is required' })
      return
    }

    setContactRowBusy(candidate.resourceName)
    try {
      const phones = editPhones
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean)
      const ok = await onEditContact(candidate, { displayName, phones })
      if (!ok) return
      setResults((previous) =>
        previous.map((row) =>
          row.resourceName === candidate.resourceName
            ? { ...row, displayName, phone: phones[0] ?? null, phone2: phones[1] ?? null }
            : row,
        ),
      )
      setContactNotice({ kind: 'success', text: `Updated ${displayName}` })
      cancelContactEdit()
    } finally {
      setContactRowBusy(null)
    }
  }

  /** Delete the Google contact after the inline confirmation. */
  const deleteContactRow = async (candidate: GoogleContactCandidate) => {
    if (!onDeleteContact) return
    setContactRowBusy(candidate.resourceName)
    try {
      const ok = await onDeleteContact(candidate)
      if (!ok) return
      setResults((previous) =>
        previous.filter((row) => row.resourceName !== candidate.resourceName),
      )
      setContactNotice({ kind: 'success', text: `Deleted ${candidate.displayName}` })
      setConfirmDeleteResource(null)
    } finally {
      setContactRowBusy(null)
    }
  }

  // ---------------------------------------------------------------------------
  // -- Handler: Add All (double tap) -------------------------------------------
  // ---------------------------------------------------------------------------

  /** Loaded Google contacts that are not customers yet — the Add scope. */
  const googleOnlyCandidates = useMemo(
    () => results.filter((candidate) => candidate.idCustomer == null),
    [results],
  )

  /** Ticked resource names, as a Set for O(1) row lookups. */
  const selectedSet = useMemo(() => new Set(selectedResources), [selectedResources])

  /** The ticked contacts, in list order (any Google row, customer or not). */
  const selectedCandidates = useMemo(
    () => results.filter((candidate) => selectedSet.has(candidate.resourceName)),
    [results, selectedSet],
  )

  /** Ticked contacts that still need a customer — the Add Selected scope. */
  const selectedAddCandidates = useMemo(
    () => selectedCandidates.filter((candidate) => candidate.idCustomer == null),
    [selectedCandidates],
  )

  /** Tick / untick one Google contact. */
  const toggleSelected = (resourceName: string) => {
    setSelectedResources((previous) =>
      previous.includes(resourceName)
        ? previous.filter((entry) => entry !== resourceName)
        : [...previous, resourceName],
    )
  }

  /** Tick / untick one customer row. */
  const toggleSelectedCustomer = (idCustomer: number) => {
    setSelectedCustomerIds((previous) =>
      previous.includes(idCustomer)
        ? previous.filter((entry) => entry !== idCustomer)
        : [...previous, idCustomer],
    )
  }

  /** The ticked customers, in list order. */
  const selectedCustomers = useMemo(
    () => customers.filter((customer) => selectedCustomerIds.includes(customer.idCustomer)),
    [customers, selectedCustomerIds],
  )

  /** Tick every row on screen (Google contacts and/or customers) — or clear. */
  const toggleSelectAll = () => {
    const googleNames = visibleGoogleCandidates.map((candidate) => candidate.resourceName)
    const customerIds = visibleCustomers.map((customer) => customer.idCustomer)
    const googleAll = googleNames.every((name) => selectedResources.includes(name))
    const customerAll = customerIds.every((id) => selectedCustomerIds.includes(id))
    const total = googleNames.length + customerIds.length
    const allSelected = total > 0 && googleAll && customerAll

    if (allSelected) {
      setSelectedResources([])
      setSelectedCustomerIds([])
      return
    }
    setSelectedResources(googleNames)
    setSelectedCustomerIds(customerIds)
  }

  /**
   * "Add Selected to Google" — pushes the ticked customers one by one, which
   * creates/updates each Google contact and writes `#IDCustomer` into its family
   * name. Double-tapped like the other bulk actions.
   */
  const handlePushSelectedTap = () => {
    if (!onPushCustomers || pushSelectedProgress) return
    if (selectedCustomers.length === 0) {
      setContactNotice({ kind: 'error', text: 'Tick the customers you want to send to Google first' })
      return
    }

    const now = Date.now()
    if (now - pushTapRef.current <= 350) {
      pushTapRef.current = 0
      const snapshot = selectedCustomers.map((customer) => ({ ...customer }))
      void onPushCustomers(snapshot).then((outcome) => {
        if (!outcome) return
        setSelectedCustomerIds((previous) =>
          previous.filter((idCustomer) => !outcome.done.includes(idCustomer)),
        )
        // Refresh the customer rows so their Google badges flip to "In Google Contacts".
        void onLoadCustomers()
          .then((list) => setCustomers(list))
          .catch(() => undefined)
        setContactNotice({
          kind: outcome.failed > 0 ? 'error' : 'success',
          text: `Sent ${outcome.pushed} customer${outcome.pushed === 1 ? '' : 's'} to Google Contacts${
            outcome.failed > 0 ? ` · ${outcome.failed} failed` : ''
          }`,
        })
      })
      return
    }

    pushTapRef.current = now
    setContactNotice({
      kind: 'success',
      text: `Double-tap Add to Google to send the ${selectedCustomers.length} ticked customer${selectedCustomers.length === 1 ? '' : 's'} to Google Contacts`,
    })
  }

  /**
   * "Add Selected" is a double tap: the first tap only opens a 350 ms window and
   * shows the hint, the second one creates a customer for every ticked contact.
   * A stray single tap can therefore never create a batch of customers.
   */
  const handleAddAllTap = () => {
    if (!onAddAllContacts || addAllProgress) return
    if (selectedAddCandidates.length === 0) {
      setContactNotice({ kind: 'error', text: 'Tick the Google contacts you want to add first' })
      return
    }

    const now = Date.now()
    if (now - addAllTapRef.current <= 350) {
      addAllTapRef.current = 0
      const snapshot = selectedAddCandidates.map((candidate) => ({ ...candidate }))
      void onAddAllContacts(snapshot).then((outcome) => {
        if (!outcome) return
        // Rows that became customers leave "Google Only" immediately.
        setResults((previous) =>
          previous.map((row) => {
            const hit = outcome.done.find((entry) => entry.resourceName === row.resourceName)
            return hit ? { ...row, idCustomer: hit.idCustomer } : row
          }),
        )
        setSelectedResources((previous) =>
          previous.filter(
            (resourceName) => !outcome.done.some((entry) => entry.resourceName === resourceName),
          ),
        )
        setContactNotice({
          kind: outcome.failed > 0 ? 'error' : 'success',
          text: `Added ${outcome.added} customer${outcome.added === 1 ? '' : 's'}${
            outcome.failed > 0 ? ` · ${outcome.failed} failed` : ''
          } — Google Contacts updated`,
        })
      })
      return
    }

    addAllTapRef.current = now
    setContactNotice({
      kind: 'success',
      text: `Double-tap Add Selected to create a customer for the ${selectedAddCandidates.length} ticked contact${selectedAddCandidates.length === 1 ? '' : 's'}`,
    })
  }

  /**
   * "Delete Selected" — same double-tap guard, because it removes Google contacts
   * for good. Only the rows Google accepted are dropped from the list.
   */
  const handleDeleteSelectedTap = () => {
    if (!onDeleteContacts || deleteProgress) return
    if (selectedCandidates.length === 0) {
      setContactNotice({ kind: 'error', text: 'Tick the Google contacts you want to delete first' })
      return
    }

    const now = Date.now()
    if (now - deleteTapRef.current <= 350) {
      deleteTapRef.current = 0
      const snapshot = selectedCandidates.map((candidate) => ({ ...candidate }))
      void onDeleteContacts(snapshot).then((outcome) => {
        if (!outcome) return
        setResults((previous) =>
          previous.filter((row) => !outcome.done.includes(row.resourceName)),
        )
        setSelectedResources((previous) =>
          previous.filter((resourceName) => !outcome.done.includes(resourceName)),
        )
        setContactNotice({
          kind: outcome.failed > 0 ? 'error' : 'success',
          text: `Deleted ${outcome.deleted} Google contact${outcome.deleted === 1 ? '' : 's'}${
            outcome.failed > 0 ? ` · ${outcome.failed} failed` : ''
          }`,
        })
      })
      return
    }

    deleteTapRef.current = now
    setContactNotice({
      kind: 'error',
      text: `Double-tap Delete Selected to remove the ${selectedCandidates.length} ticked Google contact${selectedCandidates.length === 1 ? '' : 's'}`,
    })
  }

  // ---------------------------------------------------------------------------
  // -- Effects: reset state and load customer lookups -------------------------
  // ---------------------------------------------------------------------------

  // Reset for each open
  useEffect(() => {
    if (!isOpen) return
    setQuery('')
    setError(null)
    setVisibleCount(PAGE_SIZE)
    setFilterMode('googleAll')
    setResults(presetCandidates ?? [])
    setResultsComplete(false)
    setCustomers([])
    setCustomersLoaded(false)
    setCustomersLoading(false)
    customersRequest.current = false
    setPushingId(null)
    setPushNotice(null)
    setPushStage(null)
    setContactNotice(null)
    setEditingResource(null)
    setConfirmDeleteResource(null)
    setSelectedResources([])
    setSelectedCustomerIds([])
  }, [isOpen, presetCandidates])

  // The success/error banner is transient — the row itself shows the new link state.
  useEffect(() => {
    if (!pushNotice) return
    const timer = window.setTimeout(() => setPushNotice(null), 4000)
    return () => window.clearTimeout(timer)
  }, [pushNotice])

  // The edit/delete banner is a receipt, not a status line — clear it like the
  // add-to-Google one, otherwise "Deleted …" sits on the list forever.
  useEffect(() => {
    if (!contactNotice) return
    const timer = window.setTimeout(() => setContactNotice(null), 4000)
    return () => window.clearTimeout(timer)
  }, [contactNotice])

  // ---------------------------------------------------------------------------
  // -- Handlers: load and reload address book data ----------------------------
  // ---------------------------------------------------------------------------

  /** Ask the parent for the whole address book (it owns the OAuth session). */
  const load = async (search: string) => {
    setLoading(true)
    setError(null)
    try {
      // Customer Only needs the full address book to know who is missing.
      // Other Google filters use the search text to narrow contacts server-side.
      const full = filterMode === 'customerOnly' ? undefined : search.trim() || undefined
      setResults(await onLoad(full))
      setResultsComplete(full === undefined)
      setQuery(search)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read Google contacts')
    } finally {
      setLoading(false)
    }
  }

  const reload = async () => {
    setVisibleCount(PAGE_SIZE)
    setCustomersLoading(true)
    setLoading(true)
    setError(null)
    try {
      const search = query.trim()
      const customerRequest = needsCustomers ? onLoadCustomers() : Promise.resolve(null)
      const googleRequest =
        filterMode === 'customerOnly'
          ? onLoad(undefined)
          : isGoogleFilter(filterMode)
            ? onLoad(search || undefined)
            : Promise.resolve(null)

      const [googleList, customerList] = await Promise.all([googleRequest, customerRequest])
      if (googleList) {
        setResults(googleList)
        setResultsComplete(filterMode === 'customerOnly' || search === '')
      }
      if (customerList) {
        setCustomers(customerList)
        setCustomersLoaded(true)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reload contacts')
    } finally {
      setCustomersLoading(false)
      setLoading(false)
    }
  }

  const needsCustomers = isCustomerFilter(filterMode)

  // A contact created from this sheet keeps the list open: patch its row with the new
  // customer ID, so "Google Only" drops it and "Google All"/"Both" show `Customer #id`.
  useEffect(() => {
    if (!linkedCustomer) return
    setResults((current) =>
      current.map((row) =>
        row.resourceName === linkedCustomer.resourceName
          ? { ...row, idCustomer: linkedCustomer.idCustomer }
          : row,
      ),
    )
  }, [linkedCustomer])

  // Customer filters load Com_Customer the first time they are used. The
  // in-flight guard is a ref, not the loading state: putting `customersLoading`
  // in the deps would clean this effect up on the first `setCustomersLoading(true)`
  // re-render and the request result would be discarded (spinner stuck forever).
  useEffect(() => {
    if (!isOpen || !needsCustomers || customersLoaded || customersRequest.current) return
    customersRequest.current = true
    setCustomersLoading(true)
    onLoadCustomers()
      .then((list) => {
        setCustomers(list)
        setCustomersLoaded(true)
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Could not read customers')
      })
      .finally(() => {
        customersRequest.current = false
        setCustomersLoading(false)
      })
  }, [isOpen, needsCustomers, customersLoaded, onLoadCustomers])

  // ---------------------------------------------------------------------------
  // -- Derived rows: Google / customer matches and pagination ----------------
  // ---------------------------------------------------------------------------

  // Customer Only is only meaningful once the full Google address book is loaded.
  const missingNeedsLoad = filterMode === 'customerOnly' && !resultsComplete

  const inGoogleIds = useMemo(
    () => googleMatchedCustomerIds(results, customers),
    [results, customers],
  )

  const visibleResults = useMemo<PickerRow[]>(() => {
    const customerCandidates =
      filterMode === 'customerOnly'
        ? customers.filter((customer) => !inGoogleIds.has(customer.idCustomer))
        : customers
    const customerRows: PickerRow[] = needsCustomers
      ? customerCandidates
          .filter((customer) => customerMatchesQuery(customer, query))
          .map((customer) => ({
            kind: 'customer' as const,
            customer,
            inGoogle: inGoogleIds.has(customer.idCustomer),
          }))
      : []
    const googleRows: PickerRow[] = isGoogleFilter(filterMode)
      ? (filterMode === 'googleOnly' ? results.filter((c) => c.idCustomer == null) : results)
          .map((candidate) => ({ kind: 'google' as const, candidate }))
      : []

    if (filterMode === 'both') {
      return sortPickerRows([...customerRows, ...googleRows], sortMode)
    }
    if (needsCustomers) {
      return sortPickerRows(customerRows, sortMode)
    }
    return sortPickerRows(googleRows, sortMode)
  }, [needsCustomers, filterMode, customers, results, inGoogleIds, query, sortMode])

  /** Google rows currently on screen — the Select-all scope. */
  const visibleGoogleCandidates = useMemo(
    () =>
      visibleResults
        .filter((row): row is { kind: 'google'; candidate: ListedCandidate } => row.kind === 'google')
        .map((row) => row.candidate),
    [visibleResults],
  )

  /** Customer rows currently on screen — the Select-all scope for customers. */
  const visibleCustomers = useMemo(
    () =>
      visibleResults
        .filter((row): row is { kind: 'customer'; customer: ComCustomerDTO; inGoogle: boolean } => row.kind === 'customer')
        .map((row) => row.customer),
    [visibleResults],
  )

  const mountedResults = visibleResults.slice(0, visibleCount)
  const remaining = visibleResults.length - mountedResults.length
  // Nothing to show until the address book is loaded (Google filters always;
  // Customer Only needs it to know which customers are missing).
  const showLoadHint =
    filterMode === 'googleOnly' || filterMode === 'googleAll'
      ? results.length === 0
      : missingNeedsLoad

  // Suffix for the frozen "Showing N of M" label above the scrolling rows.
  const countSuffix =
    filterMode === 'googleOnly'
      ? ' contacts not yet customers'
      : filterMode === 'googleAll'
        ? ' Google contacts'
        : filterMode === 'both'
          ? ' results across customers and Google contacts'
        : filterMode === 'customerOnly'
          ? ' customers not in Google Contacts'
          : ' customers'

  // A new list (different filter / search / load) starts again from page one
  useEffect(() => {
    setVisibleCount(PAGE_SIZE)
  }, [results, filterMode, query, customers, sortMode])

  // ---------------------------------------------------------------------------
  // -- Render: sheet header, search, filters and paged results ----------------
  // ---------------------------------------------------------------------------

  return (
    <>
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      {/* Sheet for  Google Contacts */}
      <SheetContent
        side="bottom"
        className="top-0 flex h-[100dvh] max-h-none w-full flex-col gap-0 rounded-none border-0 p-0 [&>button]:hidden"
      >
        {/* ===================================================================== */}
        {/* Header — title + reload + close                                        */}
        {/* ===================================================================== */}

        {/* Card for  Contacts header */}
        <SheetHeader className="shrink-0 px-4 py-2">
          <div className="flex min-h-9 items-center justify-between gap-2">
            <SheetTitle className="min-w-0 flex-1 truncate text-left text-base">
              {heading ?? 'Google Contacts'}
            </SheetTitle>
            <div className="flex shrink-0 items-center gap-1">
              {/* Tooltip for Find duplicate customers */}
              <AibTooltip align="end" label="Find duplicate customers">
                {/* Button for Find duplicate customers */}
                <button
                  type="button"
                  onClick={() => setDupesOpen(true)}
                  className="flex min-h-9 shrink-0 items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 text-[11px] font-semibold text-amber-800 active:bg-amber-100"
                  aria-label="Find duplicate customers"
                >
                  <Copy className="h-4 w-4" />
                  Find dupes
                </button>
              </AibTooltip>
              {/* Tooltip for Reload Google contacts and customers */}
              <AibTooltip align="end" label="Reload contacts and customers">
                {/* Button for Reload Google contacts and customers */}
                <button
                  onClick={() => void reload()}
                  disabled={loading || customersLoading}
                  className="flex min-h-9 min-w-9 items-center justify-center rounded-md border border-blue-200 bg-blue-50 text-blue-700 active:bg-blue-100 disabled:opacity-50"
                  aria-label="Reload Google contacts and customers"
                >
                  {loading || customersLoading
                    ? <Loader2 className="h-4 w-4 animate-spin" />
                    : <RefreshCw className="h-4 w-4" />}
                </button>
              </AibTooltip>
              {/* Tooltip for Close Google Contacts */}
              <AibTooltip align="end" label="Close contacts">
                {/* Button for Close Google Contacts */}
                <button
                  onClick={onClose}
                  className="flex min-h-9 min-w-9 items-center justify-center rounded-md border bg-white text-gray-600 active:bg-gray-100"
                  aria-label="Close Google contacts"
                >
                  <X className="h-4 w-4" />
                </button>
              </AibTooltip>
            </div>
          </div>
        </SheetHeader>

        {/* ===================================================================== */}
        {/* Controls — search, error, filters and count                             */}
        {/* ===================================================================== */}

        {/* Card for  Contacts controls */}
        <div className="mt-3 flex min-h-0 flex-1 flex-col gap-2 px-2">
          {/* ===================================================================== */}
          {/* Filters — Google / customer filter buttons                              */}
          {/* ===================================================================== */}

          {/* Buttons for  Both / Google / Customer filters */}
          <div className="grid w-full shrink-0 grid-cols-5 gap-1">
            {/* Button for Both customer and Google contact search */}
            <button
              type="button"
              onClick={() => setFilterMode('both')}
              aria-pressed={filterMode === 'both'}
              className={`min-h-9 w-full whitespace-nowrap rounded-md border px-0 text-[9px] font-medium tracking-tight leading-tight active:opacity-80 ${
                filterMode === 'both'
                  ? 'border-violet-600 bg-violet-600 text-white'
                  : 'border-gray-300 bg-white text-gray-700'
              }`}
            >
              Both
            </button>
            {/* Button for Google Only (Google contacts not yet customers) */}
            <button
              type="button"
              onClick={() => setFilterMode('googleOnly')}
              aria-pressed={filterMode === 'googleOnly'}
              className={`min-h-9 w-full whitespace-nowrap rounded-md border px-0 text-[9px] font-medium tracking-tight leading-tight active:opacity-80 ${
                filterMode === 'googleOnly'
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-gray-300 bg-white text-gray-700'
              }`}
            >
              Google Only
            </button>
            {/* Button for Google All (every Google contact) */}
            <button
              type="button"
              onClick={() => setFilterMode('googleAll')}
              aria-pressed={filterMode === 'googleAll'}
              className={`min-h-9 w-full whitespace-nowrap rounded-md border px-0 text-[9px] font-medium tracking-tight leading-tight active:opacity-80 ${
                filterMode === 'googleAll'
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-gray-300 bg-white text-gray-700'
              }`}
            >
              Google All
            </button>
            {/* Button for Customer Only (customers with no Google contact yet) */}
            <button
              type="button"
              onClick={() => setFilterMode('customerOnly')}
              aria-pressed={filterMode === 'customerOnly'}
              className={`min-h-9 w-full whitespace-nowrap rounded-md border px-0 text-[9px] font-medium tracking-tight leading-tight active:opacity-80 ${
                filterMode === 'customerOnly'
                  ? 'border-amber-500 bg-amber-500 text-white'
                  : 'border-gray-300 bg-white text-gray-700'
              }`}
            >
              Customer Only
            </button>
            {/* Button for Customer All (every customer) */}
            <button
              type="button"
              onClick={() => setFilterMode('customerAll')}
              aria-pressed={filterMode === 'customerAll'}
              className={`min-h-9 w-full whitespace-nowrap rounded-md border px-0 text-[9px] font-medium tracking-tight leading-tight active:opacity-80 ${
                filterMode === 'customerAll'
                  ? 'border-amber-500 bg-amber-500 text-white'
                  : 'border-gray-300 bg-white text-gray-700'
              }`}
            >
              Customer All
            </button>
          </div>

          {/* ===================================================================== */}
          {/* Search — query input + Load/Search action                              */}
          {/* ===================================================================== */}

          {/* Input for  Google contact / customer search */}
          <div className="flex shrink-0 gap-2">
            <Input
              placeholder={
                filterMode === 'both'
                  ? 'Search name, phone, ID & Google contacts...'
                  : needsCustomers
                    ? 'Search name, phone or ID...'
                    : 'Search Google contacts...'
              }
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  void load(query)
                }
              }}
              className="h-10 flex-1"
            />
            {/* Button for Load Google contacts */}
            <button
              onClick={() => void load(query)}
              disabled={loading}
              className="flex min-h-10 items-center justify-center gap-1 rounded-md bg-blue-600 px-3 text-sm font-medium text-white active:bg-blue-700 disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              {filterMode === 'both' ? 'Search' : 'Load'}
            </button>
          </div>

          {/* AibCard for  Google contacts error */}
          {error && (
            <div className="shrink-0 rounded border border-red-200 bg-red-50 p-2 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* AibCard for  Add-to-Google result */}
          {pushNotice && (
            <div
              className={`shrink-0 rounded border p-2 text-sm ${
                pushNotice.kind === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-red-200 bg-red-50 text-red-700'
              }`}
            >
              {pushNotice.text}
            </div>
          )}

          {/* AibCard for  Google contact edit/delete result */}
          {contactNotice && (
            <div
              className={`shrink-0 rounded border p-2 text-sm ${
                contactNotice.kind === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-red-200 bg-red-50 text-red-700'
              }`}
              role="status"
            >
              {contactNotice.text}
            </div>
          )}

          {/* AibCard for  Google contact chooser — several contacts matched one customer */}
          {pushStage && (
            <div className="shrink-0 space-y-1 rounded-lg border border-amber-200 bg-amber-50 p-2">
              {/* Label for  Chooser heading */}
              <p className="px-1 text-[11px] font-semibold text-amber-900">
                {pushStage.candidates.length} Google contacts match{' '}
                {pushStage.customer.customerName} #{pushStage.customer.idCustomer} — pick the one
                to update
              </p>
              {pushStage.candidates.map((candidate) => (
                /* Button for Use this Google contact */
                <button
                  key={candidate.resourceName}
                  type="button"
                  onClick={() => void pushCustomer(pushStage.customer, candidate.resourceName)}
                  disabled={pushingId !== null}
                  className="flex w-full items-center justify-between gap-2 rounded-md border border-amber-200 bg-white px-2 py-1.5 text-left active:bg-amber-100 disabled:opacity-50"
                >
                  <span className="min-w-0">
                    {/* Label for  Candidate name and phones */}
                    <span className="block truncate text-sm font-medium text-gray-900">
                      {candidate.displayName}
                    </span>
                    <span className="block truncate text-xs text-gray-500" dir="ltr">
                      {candidatePhones(candidate)}
                    </span>
                  </span>
                  {pushingId === pushStage.customer.idCustomer ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin text-amber-700" />
                  ) : (
                    <CloudUpload className="h-4 w-4 shrink-0 text-amber-700" />
                  )}
                </button>
              ))}
              {/* Button for Cancel the chooser */}
              <button
                type="button"
                onClick={() => setPushStage(null)}
                className="w-full rounded-md border border-gray-300 bg-white py-1.5 text-sm font-medium text-gray-700 active:bg-gray-100"
              >
                Cancel
              </button>
            </div>
          )}

          {/* Card for  Listed count, Add All and sort control — one frozen line */}
          <div className="flex shrink-0 items-center gap-1 px-1">
            {/* Label for  Listed / total count */}
            {!showLoadHint && visibleResults.length > 0 ? (
              <p className="min-w-0 flex-1 truncate text-[11px] font-medium text-gray-500">
                Showing {mountedResults.length} of {visibleResults.length}
                {countSuffix}
              </p>
            ) : (
              <span className="min-w-0 flex-1 text-[11px] text-gray-400">Sort</span>
            )}
            {/* Button for  Select all / clear the listed rows */}
            {(((onAddAllContacts || onDeleteContacts) && isGoogleFilter(filterMode) && visibleGoogleCandidates.length > 0) ||
              (onPushCustomers && needsCustomers && visibleCustomers.length > 0)) &&
              !addAllProgress && !deleteProgress && !pushSelectedProgress && (
              <button
                type="button"
                onClick={toggleSelectAll}
                className="min-h-7 shrink-0 whitespace-nowrap rounded border border-gray-300 bg-white px-1.5 text-[11px] font-semibold text-gray-700 active:bg-gray-100"
                aria-label={selectedResources.length + selectedCustomerIds.length > 0 ? 'Clear the selection' : 'Select every listed row'}
              >
                {selectedResources.length + selectedCustomerIds.length > 0 ? 'None' : 'All'}
              </button>
            )}
            {/* Card for  Delete Selected — double tap, any Google filter */}
            {onDeleteContacts && isGoogleFilter(filterMode) && selectedCandidates.length > 0 && (
              deleteProgress ? (
                /* Card for  Delete Selected progress */
                <div className="flex shrink-0 items-center gap-1 rounded border border-red-200 bg-red-50 px-1 py-0.5 text-[11px] font-semibold text-red-700">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  {deleteProgress.done}/{deleteProgress.total}
                  {/* Button for  Stop the Delete Selected run */}
                  <button
                    type="button"
                    onClick={onCancelDelete}
                    className="rounded border border-red-300 bg-white px-1 text-[10px] font-semibold text-red-700 active:bg-red-100"
                    aria-label="Stop deleting Google contacts"
                  >
                    Stop
                  </button>
                </div>
              ) : (
                /* Tooltip for  Delete Selected (double-tap) */
                <AibTooltip align="end" label={`Double-tap: delete the ${selectedCandidates.length} ticked Google contact(s) from Google Contacts`}>
                  {/* Button for  Delete the selected Google contacts */}
                  <button
                    type="button"
                    onClick={handleDeleteSelectedTap}
                    disabled={busy}
                    className="flex min-h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded border border-red-200 bg-red-50 px-1.5 text-[11px] font-semibold text-red-700 active:bg-red-100 disabled:opacity-50"
                    aria-label={`Delete the ${selectedCandidates.length} selected Google contacts — double-tap`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {selectedCandidates.length}
                  </button>
                </AibTooltip>
              )
            )}
            {/* Card for  Add Selected to Google — double tap, customer filters */}
            {onPushCustomers && needsCustomers && selectedCustomers.length > 0 && (
              pushSelectedProgress ? (
                /* Card for  Add Selected to Google progress */
                <div className="flex shrink-0 items-center gap-1 rounded border border-sky-200 bg-sky-50 px-1 py-0.5 text-[11px] font-semibold text-sky-800">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  {pushSelectedProgress.done}/{pushSelectedProgress.total}
                  {/* Button for  Stop the Add Selected to Google run */}
                  <button
                    type="button"
                    onClick={onCancelPushSelected}
                    className="rounded border border-sky-300 bg-white px-1 text-[10px] font-semibold text-sky-800 active:bg-sky-100"
                    aria-label="Stop sending customers to Google"
                  >
                    Stop
                  </button>
                </div>
              ) : (
                /* Tooltip for  Add Selected to Google (double-tap) */
                <AibTooltip align="end" label={`Double-tap: send the ${selectedCustomers.length} ticked customer(s) to Google Contacts with #IDCustomer`}>
                  {/* Button for  Add the selected customers to Google Contacts */}
                  <button
                    type="button"
                    onClick={handlePushSelectedTap}
                    disabled={busy}
                    className="flex min-h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded border border-sky-200 bg-sky-50 px-1.5 text-[11px] font-semibold text-sky-800 active:bg-sky-100 disabled:opacity-50"
                    aria-label={`Send the ${selectedCustomers.length} selected customers to Google Contacts — double-tap`}
                  >
                    <CloudUpload className="h-3.5 w-3.5" />
                    {selectedCustomers.length}
                  </button>
                </AibTooltip>
              )
            )}
            {/* Card for  Add All — double tap, Google Only filter */}
            {onAddAllContacts && filterMode === 'googleOnly' && googleOnlyCandidates.length > 0 && (
              addAllProgress ? (
                /* Card for  Add All progress */
                <div className="flex shrink-0 items-center gap-1 rounded border border-sky-200 bg-sky-50 px-1 py-0.5 text-[11px] font-semibold text-sky-800">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  {addAllProgress.done}/{addAllProgress.total}
                  {/* Button for  Stop the Add All run */}
                  <button
                    type="button"
                    onClick={onCancelAddAll}
                    className="rounded border border-sky-300 bg-white px-1 text-[10px] font-semibold text-sky-800 active:bg-sky-100"
                    aria-label="Stop adding customers"
                  >
                    Stop
                  </button>
                </div>
              ) : (
                /* Tooltip for  Add Selected (double-tap) */
                <AibTooltip align="end" label={`Double-tap: create a customer for the ${selectedCandidates.length} ticked contact(s) and tag each Google contact with #IDCustomer`}>
                  {/* Button for  Add the selected Google contacts as customers */}
                  <button
                    type="button"
                    onClick={handleAddAllTap}
                    disabled={busy || selectedCandidates.length === 0}
                    className="flex min-h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded border border-emerald-200 bg-emerald-50 px-1.5 text-[11px] font-semibold text-emerald-800 active:bg-emerald-100 disabled:opacity-50"
                    aria-label={`Add the ${selectedCandidates.length} selected Google contacts as customers — double-tap`}
                  >
                    <Users className="h-3.5 w-3.5" />
                    Add Selected {selectedCandidates.length}
                  </button>
                </AibTooltip>
              )
            )}
            {/* Select for  Sort order */}
            <select
              value={sortMode}
              onChange={(event) => setSortMode(event.target.value as SortMode)}
              className="dialer-filter-select shrink-0 bg-background text-[11px]"
              aria-label="Sort the list by name or phone"
            >
              <option value="name">A–Z</option>
              <option value="nameDesc">Z–A</option>
              <option value="phone">Phone</option>
              <option value="id">ID A–Z</option>
              <option value="idDesc">ID Z–A</option>
            </select>
          </div>

          {/* ===================================================================== */}
          {/* Results — paged customer and Google contact cards                       */}
          {/* ===================================================================== */}

          {/* Scrollable rows — title, search, Load and the filters stay fixed */}
          <div className="min-h-0 flex-1 overflow-y-auto px-1 pb-[calc(1rem+env(safe-area-inset-bottom))]">

          {showLoadHint ? (
            <p className="py-8 text-center text-sm text-gray-500">
              {filterMode === 'customerOnly'
                ? 'Tap Load to read Google contacts — needed to know which customers are missing.'
                : 'Tap Load to read your Google contacts.'}
            </p>
          ) : needsCustomers && customersLoading && !customersLoaded ? (
            <p className="py-8 text-center text-sm text-gray-500">Loading customers…</p>
          ) : visibleResults.length === 0 ? (
            /* AibCard for  No matching rows */
            <div className="space-y-2 rounded-lg border border-dashed border-gray-300 bg-white p-4 text-center">
              <p className="text-sm text-gray-600">
                {filterMode === 'googleOnly'
                  ? 'Every matching Google contact is already a customer.'
                  : filterMode === 'both'
                    ? 'No matching customers or Google contacts.'
                  : filterMode === 'customerOnly'
                    ? 'Every matching customer is already in Google Contacts.'
                    : filterMode === 'customerAll'
                      ? 'No matching customers.'
                      : 'No matching Google contacts.'}
              </p>
              {(filterMode === 'googleOnly' || filterMode === 'customerOnly') && (
                /* Button for Show all in this pair */
                <button
                  onClick={() =>
                    setFilterMode(filterMode === 'googleOnly' ? 'googleAll' : 'customerAll')
                  }
                  className="min-h-9 rounded-md border bg-white px-3 text-sm font-medium text-gray-700 active:bg-gray-100"
                >
                  Show all
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-1.5">
              {mountedResults.map((row) => {
                if (row.kind === 'customer') {
                  const { customer, inGoogle } = row
                  return (
                    /* Card for  Customer result */
                    <div
                      key={`c:${customer.idCustomer}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white p-3"
                    >
                      {/* Checkbox for  Select this customer for Google */}
                      {onPushCustomers && (
                        <input
                          type="checkbox"
                          checked={selectedCustomerIds.includes(customer.idCustomer)}
                          onChange={() => toggleSelectedCustomer(customer.idCustomer)}
                          className="h-4 w-4 shrink-0 accent-emerald-600"
                          aria-label={`Select ${customerDisplayName(customer)} for Add to Google`}
                        />
                      )}
                      <div className="min-w-0">
                        {/* Label for  Customer ID and name — ID first */}
                        <p className="flex min-w-0 items-center gap-1 truncate text-sm font-medium text-gray-900">
                          {/* Button for Customer ID (double-tap -> add to Work Order) */}
                          <span
                            role={onAddToWorkOrder ? 'button' : undefined}
                            tabIndex={onAddToWorkOrder ? 0 : undefined}
                            onClick={() => handleIdTap(customer.idCustomer)}
                            onKeyDown={(event) => {
                              if (onAddToWorkOrder && (event.key === 'Enter' || event.key === ' ')) {
                                event.preventDefault()
                                onAddToWorkOrder(customer.idCustomer)
                              }
                            }}
                            className={onAddToWorkOrder
                              ? 'shrink-0 cursor-pointer select-none rounded bg-gray-100 px-1 text-[11px] font-semibold tabular-nums text-gray-600 active:bg-sky-100 active:text-sky-700'
                              : 'shrink-0 rounded bg-gray-100 px-1 text-[11px] font-semibold tabular-nums text-gray-600'}
                            title={onAddToWorkOrder ? 'Double-tap to add a Work Order' : undefined}
                            aria-label={onAddToWorkOrder ? `Customer #${customer.idCustomer} - double-tap to add a work order` : undefined}
                          >
                            #{customer.idCustomer}
                          </span>
                          {/* Label for  Customer name */}
                          <span className="truncate">{customerDisplayName(customer)}</span>
                        </p>
                        {/* Label for  Customer phones */}
                        <p className="truncate text-xs text-gray-500" dir="ltr">
                          {customerPhones(customer)}
                        </p>
                        {/* Label for  Google presence badge */}
                        <p
                          className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[11px] font-medium ${
                            inGoogle
                              ? 'bg-emerald-100 text-emerald-800'
                              : resultsComplete
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {inGoogle
                            ? 'In Google Contacts'
                            : resultsComplete
                              ? 'Not in Google Contacts'
                              : 'Load to check Google'}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        {/* Button for Add to Google — icon only */}
                        {onPushCustomer && (
                          /* Tooltip for  Add to Google */
                          <AibTooltip
                            align="end"
                            label={
                              inGoogle
                                ? `Update ${customer.customerName} in Google Contacts`
                                : `Add ${customer.customerName} to Google Contacts`
                            }
                          >
                            {/* Button for Add/Update in Google Contacts */}
                            <button
                              onClick={() => void pushCustomer(customer)}
                              disabled={busy || pushingId !== null}
                              className="flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-md border border-blue-200 bg-blue-50 text-blue-700 active:bg-blue-100 disabled:opacity-50"
                              aria-label={
                                inGoogle ? 'Update in Google Contacts' : 'Add to Google Contacts'
                              }
                            >
                              {pushingId === customer.idCustomer ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <CloudUpload className="h-4 w-4" />
                              )}
                            </button>
                          </AibTooltip>
                        )}

                        {/* Button for Edit customer — icon only */}
                        {onOpenCustomer && (
                          /* Tooltip for  Edit customer */
                          <AibTooltip align="end" label={`Edit customer #${customer.idCustomer}`}>
                            <button
                              onClick={() => onOpenCustomer(customer.idCustomer)}
                              disabled={busy}
                              className="flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-md border border-gray-200 bg-white text-gray-700 active:bg-gray-100 disabled:opacity-50"
                              aria-label="Edit customer"
                            >
                              {busy ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Pencil className="h-4 w-4" />
                              )}
                            </button>
                          </AibTooltip>
                        )}
                      </div>
                    </div>
                  )
                }

                const candidate = row.candidate
                const already = candidate.idCustomer != null
                return (
                  /* Card for  Google contact result */
                  <div
                    key={`g:${candidate.resourceName}`}
                    className="flex items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white p-3"
                  >
                    {/* Checkbox for  Select this Google contact */}
                    {(onAddAllContacts || onDeleteContacts) && editingResource !== candidate.resourceName && (
                      <input
                        type="checkbox"
                        checked={selectedSet.has(candidate.resourceName)}
                        onChange={() => toggleSelected(candidate.resourceName)}
                        className="h-4 w-4 shrink-0 accent-emerald-600"
                        aria-label={`Select ${candidate.displayName} for Add Selected`}
                      />
                    )}
                    {editingResource === candidate.resourceName ? (
                      /* Card for  Google contact inline editor */
                      <div className="min-w-0 flex-1 space-y-1">
                        {/* Input for  Google contact name */}
                        <Input
                          value={editName}
                          onChange={(event) => setEditName(event.target.value)}
                          placeholder="Name"
                          className="ionic-input-compact h-8 min-h-0 text-sm"
                          aria-label="Google contact name"
                        />
                        {/* Input for  Google contact phones (comma separated) */}
                        <Input
                          value={editPhones}
                          onChange={(event) => setEditPhones(event.target.value)}
                          placeholder="Phone, Phone 2"
                          className="ionic-input-compact h-8 min-h-0 text-sm"
                          aria-label="Google contact phones, comma separated"
                        />
                      </div>
                    ) : (
                      <div className="min-w-0">
                        {/* Label for  Candidate name */}
                        <p className="truncate text-sm font-medium text-gray-900">
                          {candidate.displayName}
                        </p>
                        {/* Label for  Candidate phones */}
                        <p className="truncate text-xs text-gray-500" dir="ltr">
                          {candidatePhones(candidate)}
                        </p>
                        {/* Label for  Existing customer badge */}
                        {already && (
                          <p
                            role={onAddToWorkOrder ? 'button' : undefined}
                            tabIndex={onAddToWorkOrder ? 0 : undefined}
                            onClick={() => candidate.idCustomer != null && handleIdTap(candidate.idCustomer)}
                            onKeyDown={(event) => {
                              if (onAddToWorkOrder && candidate.idCustomer != null && (event.key === 'Enter' || event.key === ' ')) {
                                event.preventDefault()
                                onAddToWorkOrder(candidate.idCustomer)
                              }
                            }}
                            className={onAddToWorkOrder ? 'mt-1 inline-block cursor-pointer select-none rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-800 active:bg-amber-200' : 'mt-1 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-800'}
                            title={onAddToWorkOrder ? 'Double-tap to add a Work Order' : undefined}
                            aria-label={onAddToWorkOrder ? `Customer #${candidate.idCustomer} - double-tap to add a work order` : undefined}
                          >
                            Customer #{candidate.idCustomer}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Card for  Google contact row actions */}
                    <div className="flex shrink-0 items-center gap-1">
                      {/* Editor open: Save / Cancel */}
                      {editingResource === candidate.resourceName ? (
                        <>
                          {/* Button for  Save the Google contact */}
                          <button
                            type="button"
                            onClick={() => void saveContactEdit(candidate)}
                            disabled={contactRowBusy === candidate.resourceName}
                            className="flex min-h-10 min-w-10 items-center justify-center rounded-md border border-emerald-200 bg-emerald-50 text-emerald-700 active:bg-emerald-100 disabled:opacity-50"
                            aria-label="Save the Google contact"
                          >
                            {contactRowBusy === candidate.resourceName
                              ? <Loader2 className="h-4 w-4 animate-spin" />
                              : <Check className="h-4 w-4" />}
                          </button>
                          {/* Button for  Cancel the Google contact edit */}
                          <button
                            type="button"
                            onClick={cancelContactEdit}
                            className="flex min-h-10 min-w-10 items-center justify-center rounded-md border bg-white text-gray-600 active:bg-gray-100"
                            aria-label="Cancel the Google contact edit"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </>
                      ) : (
                        <>
                          {/* Button for  Delete the Google contact (inline confirm) */}
                          {onDeleteContact && (
                            confirmDeleteResource === candidate.resourceName ? (
                              /* Button for  Confirm deleting the Google contact */
                              <button
                                type="button"
                                onClick={() => void deleteContactRow(candidate)}
                                disabled={contactRowBusy === candidate.resourceName}
                                className="flex min-h-10 items-center justify-center rounded-md border border-red-300 bg-red-50 px-2 text-xs font-semibold text-red-700 active:bg-red-100 disabled:opacity-50"
                                aria-label={`Confirm deleting ${candidate.displayName}`}
                              >
                                {contactRowBusy === candidate.resourceName
                                  ? <Loader2 className="h-4 w-4 animate-spin" />
                                  : 'Delete?'}
                              </button>
                            ) : (
                              /* Tooltip for  Delete the Google contact */
                              <AibTooltip align="end" label={`Delete ${candidate.displayName} from Google Contacts`}>
                                {/* Button for  Delete the Google contact */}
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteResource(candidate.resourceName)}
                                  className="flex min-h-10 min-w-10 items-center justify-center rounded-md border border-red-200 bg-red-50 text-red-600 active:bg-red-100"
                                  aria-label="Delete the Google contact"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </AibTooltip>
                            )
                          )}
                          {/* Button for  Edit the Google contact (name + phones) */}
                          {onEditContact && (
                            /* Tooltip for  Edit the Google contact */
                            <AibTooltip align="end" label="Edit this Google contact">
                              {/* Button for  Edit the Google contact */}
                              <button
                                type="button"
                                onClick={() => startContactEdit(candidate)}
                                disabled={busy}
                                className="flex min-h-10 min-w-10 items-center justify-center rounded-md border bg-white text-gray-600 active:bg-gray-100 disabled:opacity-50"
                                aria-label="Edit the Google contact"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                            </AibTooltip>
                          )}
                          {/* Button for Create/Open customer — icon only */}
                          {/* Tooltip for  Create/Open customer */}
                          <AibTooltip
                            align="end"
                            label={
                              already
                                ? `Open customer #${candidate.idCustomer}`
                                : pickHint ?? 'Create a customer from this Google contact'
                            }
                          >
                            <button
                              onClick={() =>
                                already && onOpenCustomer
                                  ? onOpenCustomer(candidate.idCustomer as number)
                                  : onPick(candidate)
                              }
                              disabled={busy}
                              className={`flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-md border active:opacity-80 disabled:opacity-50 ${
                                already
                                  ? 'border-amber-200 bg-amber-50 text-amber-700'
                                  : 'border-blue-200 bg-blue-50 text-blue-700'
                              }`}
                              aria-label={
                                already
                                  ? 'Open existing customer'
                                  : pickHint ?? 'Create customer'
                              }
                            >
                              {busy ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : already ? (
                                <Pencil className="h-4 w-4" />
                              ) : (
                                <UserPlus className="h-4 w-4" />
                              )}
                            </button>
                          </AibTooltip>
                        </>
                      )}
                    </div>
                  </div>
                )
              })}

              {/* Sentinel for  Auto-load the next page on scroll */}
              {remaining > 0 && <div ref={sentinelRef} className="h-6" aria-hidden="true" />}
            </div>
          )}
          </div>
        </div>
      </SheetContent>
    </Sheet>

    {/* Sheet for  Duplicate customers — only mounted while open: mounting it at
        boot drags TabCustomerSheet (and its Google/Maps children) into the shell. */}
    {dupesOpen && (
      <Suspense fallback={null}>
        <TabCustomerDuplicatesSheet
          isOpen
          onClose={() => setDupesOpen(false)}
          onMerged={() => { void reload() }}
        />
      </Suspense>
    )}
    </>
  )
}
