//#region web/src/features/Com/Customer/Tab/TabCustomerSheet/TabCustomerSheet.tsx
/**
 * TabCustomerSheet — Bottom-sheet customer editor for mobile.
 * Mobile counterpart of Lap/LapCustomerSheet/LapCustomerSheet (same payloads and lookups).
 * Supports full-screen page mode and an optional half-height bottom-sheet mode.
 * - Create mode: opens from the mobile page "Add Customer" button (defaults pre-filled),
 *   or from the Dialer's empty result ("Add … as a customer") which seeds First Name
 *   from the search text, Phone 1 from a typed number, and Group / Mark from the
 *   active Dialer filters.
 * - Edit mode: opens when a customer card is tapped.
 * - Delete: edit mode only, confirm, then removes the customer via the API.
 *
 * Hierarchy:
 *   Sheet root (bottom, full-screen)
 *     ├─ Header          → title (IDC / New) + Google fill row (create) + Google badge + actions + Contact Persons
 *     ├─ Scroll body
 *     │   ├─ Error banner
 *     │   ├─ Notice     → last Google result, Google fill message or failure
 *     │   ├─ Identity   → First Name*
 *     │   ├─ Identity   → Last Name
 *     │   ├─ Contact    → Phone 1 | Phone 2 | City | TRN
 *     │   ├─ Customer Group → used by the Dialer filter
 *     │   ├─ Director   → native select | Mark select (colored)
 *     │   ├─ Location   → Latitude | Longitude + collapsible AibMapGoogle + default location row
 *     │   ├─ Contact    → Address
 *     │   ├─ Flags      → Sale / Work / Parts / Bulk checkboxes (one row)
 *     │   └─ Contacts   → Contact Persons button (edit mode)
 *     ├─ Footer          → Delete | Cancel | Save | Save & Order (create mode)
 *     ├─ Contact sheet   → TabCustomerContactSheet (edit mode only)
 *     └─ Google picker   → GoogleContactsPicker (create: fill the form · edit: link to a contact)
 *
 * Google Contacts (the customer IS the Google contact):
 *   GivenName  = FirstName + LastName
 *   FamilyName = '#' + IDCustomer
 *   Phones     = Phone1 + Phone2
 *
 * Create-mode Google fill: the header's Google button lists the Google contacts
 * and copies the chosen one's name + phones into the form. Nothing is written
 * until Save, so the normal create path (and its defaults) still applies.
 *
 * Enter chain:
 *   First Name → Last Name → City → Phone 1 → Phone 2 → Customer Group → Director
 *   (ArrowDown opens the picker) → Mark → TRN → Latitude → Longitude → Address → Save/Update
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useEffect, useState, useRef } from 'react'
import { toast } from 'sonner'
import { Users, Trash2, X, Cloud, UserPlus, Phone } from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { AibLabel } from '@/core/AibComponents/Aiblabel'
import { AibMapGoogle } from '@/core/AibComponents/AibMapGoogle'
import { AibTooltip } from '@/core/AibComponents/AibTooltip'
import { AibIconWhatsApp } from '@/core/AibComponents/AibIconWhatsApp'
import { formatPhone, whatsappHrefOf } from '@/lib/format'
import type {
  ComCustomerDTO,
  ComCustomerContactDTO,
} from '../../Customer.types'
import {
  createComCustomer,
  updateComCustomer,
  deleteComCustomer,
  getComCustomers,
  getDistinctCities,
  getDistinctLastNames,
  getCustomerContacts,
} from '../../Customer.api'
import { splitGoogleContactName } from '../../Customer.utils'
import { getComResources } from '../../../Resources/Resources.api'
import type { ComResourceDTO } from '../../../Resources/Resources.types'
import { TabCustomerContactSheet } from './TabCustomerContactSheet'
import { useCustomerGoogleSync } from '../../hooks/useCustomerGoogleSync'
import { useCustomerGroups } from '../../hooks/useCustomers'
import {
  CustomerGoogleActions,
  CustomerGoogleBadge,
  GoogleContactsPicker,
  type GooglePickerCandidate,
} from '../TabCustomerGoogle/TabCustomerGoogleSync'

// -------------------------------------------------------------------------------
// -- Props ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface TabCustomerSheetProps {
  isOpen: boolean
  onClose: () => void
  initialFirstname?: string
  /** Pre-fill Phone 1 in create mode (the Dialer hands over a typed number). */
  initialPhone?: string
  /** Pre-fill Latitude in create mode (shared-location sheet hands over its coords). */
  initialLocLatitude?: string
  /** Pre-fill Longitude in create mode. */
  initialLocLongitude?: string
  /** Pre-fill Customer Group in create mode (default 1). */
  initialIdGroup?: number
  /** Pre-fill Mark in create mode (default '2'). */
  initialMark?: string | null
  customer?: ComCustomerDTO | null
  onCreated?: (customer: ComCustomerDTO) => void
  /**
   * Create-mode only: renders an extra "Save & Order" button beside Cancel/Save.
   * It saves the same record and then hands it back, so the caller can open the
   * Add Work Order form for the new customer.
   */
  onSaveAndOrder?: (customer: ComCustomerDTO) => void
  onUpdated?: (customer: ComCustomerDTO) => void
  onDeleted?: (customerId: number) => void
  /** Show the Delete action in edit mode (default true; disable when opened from other features). */
  allowDelete?: boolean
  /** Render as a half-height bottom sheet instead of a full-screen editor. */
  halfHeight?: boolean
  /** Open another customer in this sheet (edit icon on customer rows in the Google picker). */
  onEditCustomer?: (idCustomer: number) => void
}

// -------------------------------------------------------------------------------
// -- Constants: mark rating options ---------------------------------------------
// -------------------------------------------------------------------------------

const MARK_RATING_OPTIONS = [
  { value: '1', label: '1 - Premium', color: 'text-green-600' },
  { value: '2', label: '2 - Good', color: 'text-blue-600' },
  { value: '3', label: '3 - Risky', color: 'text-yellow-600' },
  { value: '4', label: '4 - Bad', color: 'text-red-600' },
] as const

// -------------------------------------------------------------------------------
// -- Constants: compact field metrics (mobile) ----------------------------------
// -------------------------------------------------------------------------------

// Shorter controls + smaller text keep the whole form reachable with less scrolling.
// `ionic-input-compact` (index.css) zeroes the inner vertical padding and the Ionic 44px
// host floor — Tailwind `px-*`/`py-*` never applied because ion-input's :host sets
// `padding: 0 !important`.
const compactInputClass = 'ionic-input-compact h-8 min-h-0 w-full text-sm'
const compactSelectClass = 'h-8 w-full rounded-md border border-input bg-transparent px-2 py-0 text-sm shadow-sm disabled:cursor-not-allowed disabled:opacity-50'

// -------------------------------------------------------------------------------
// -- Helpers: name case and suggestion relevance --------------------------------
// -------------------------------------------------------------------------------

/** Convert first letter of each word to uppercase */
const toProperCase = (val: string) =>
  val.replace(/\b\w/g, (c) => c.toUpperCase())

/** Sort suggestions by relevance: matches starting with the typed text first, then alphabetically */
const sortByRelevance = (options: string[], typed: string) =>
  options
    .slice()
    .sort((a, b) => {
      const aStarts = a.toLowerCase().startsWith(typed.toLowerCase())
      const bStarts = b.toLowerCase().startsWith(typed.toLowerCase())
      if (aStarts && !bStarts) return -1
      if (!aStarts && bStarts) return 1
      return a.localeCompare(b)
    })

// -------------------------------------------------------------------------------
// -- Default location helpers (client-only, localStorage) -----------------------
// -------------------------------------------------------------------------------

const LS_KEY = 'defaultMapLocation'

function loadDefaultLocation(): { lat: string; lng: string } {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (raw) {
      const obj = JSON.parse(raw)
      if (typeof obj.lat === 'number' && typeof obj.lng === 'number') {
        return { lat: String(obj.lat), lng: String(obj.lng) }
      }
    }
  } catch { /* ignore */ }
  return { lat: '', lng: '' }
}

function saveDefaultLocation(lat: string, lng: string) {
  const latN = Number(lat)
  const lngN = Number(lng)
  if (Number.isFinite(latN) && Number.isFinite(lngN)) {
    localStorage.setItem(LS_KEY, JSON.stringify({ lat: latN, lng: lngN }))
  }
}

// -------------------------------------------------------------------------------
// -- TabCustomerSheet ------------------------------------------------------------
// -------------------------------------------------------------------------------

export function TabCustomerSheet({
  isOpen,
  onClose,
  initialFirstname = '',
  initialPhone = '',
  initialLocLatitude = '',
  initialLocLongitude = '',
  initialIdGroup = 1,
  initialMark = '2',
  customer = null,
  onCreated,
  onSaveAndOrder,
  onUpdated,
  onDeleted,
  allowDelete = true,
  halfHeight = false,
  onEditCustomer,
}: TabCustomerSheetProps) {
  const isEditMode = !!customer

  // Half-height mode runs inside a WebView with windowSoftInputMode=adjustResize: opening
  // the soft keyboard shrinks the layout viewport, so `h-[50dvh]` collapses to half of the
  // remaining area and the form body only shows the focused input (all other fields look
  // missing). Track the keyboard through viewport shrink and, while it is open, expand the
  // sheet to the full visible viewport (`100dvh` = the area above the keyboard) so every
  // field/column stays reachable; collapse back to half height once the keyboard closes.
  const [keyboardOpen, setKeyboardOpen] = useState(false)
  const maxViewportHeightRef = useRef(0)

  useEffect(() => {
    if (!halfHeight || !isOpen) {
      maxViewportHeightRef.current = 0
      setKeyboardOpen(false)
      return
    }
    const update = () => {
      const height = window.visualViewport?.height ?? window.innerHeight
      if (height > maxViewportHeightRef.current) maxViewportHeightRef.current = height
      setKeyboardOpen(height < maxViewportHeightRef.current * 0.8)
    }
    update()
    window.visualViewport?.addEventListener('resize', update)
    window.addEventListener('resize', update)
    return () => {
      window.visualViewport?.removeEventListener('resize', update)
      window.removeEventListener('resize', update)
    }
  }, [halfHeight, isOpen])

  // -----------------------------------------------------------------------------
  // -- Form state ----------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const [firstname, setFirstname] = useState(initialFirstname)
  const [lastname, setLastname] = useState('')
  const [phone1, setPhone1] = useState('')
  const [phone2, setPhone2] = useState('')
  const [city, setCity] = useState('Dhaid')
  const [address, setAddress] = useState('-')
  const [trn, setTrn] = useState('')
  const [locLatitude, setLocLatitude] = useState('')
  const [locLongitude, setLocLongitude] = useState('')
  const [mark, setMark] = useState<string | null>('2')
  const [idGroup, setIdGroup] = useState(1)
  const [idDirector, setIdDirector] = useState<number>(10)
  const [sale, setSale] = useState(true)
  const [work, setWork] = useState(true)
  const [parts, setParts] = useState(true)
  const [bulk, setBulk] = useState(true)

  // -----------------------------------------------------------------------------
  // -- Default map location state (client-only) ----------------------------------
  // -----------------------------------------------------------------------------

  const [defaultMapLat, setDefaultMapLat] = useState('')
  const [defaultMapLng, setDefaultMapLng] = useState('')
  // The map is opt-in on mobile: mounting it eagerly shows Google's auth/project
  // error dialog over the form when the API key is not valid for this origin.
  const [showMap, setShowMap] = useState(false)

  // -----------------------------------------------------------------------------
  // -- UI state ------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [contactSheetOpen, setContactSheetOpen] = useState(false)
  const [contactCount, setContactCount] = useState(0)

  // -----------------------------------------------------------------------------
  // -- Google Contact link (the customer IS the Google contact) -------------------
  // -----------------------------------------------------------------------------

  // Mirrors the `customer` prop, then follows whatever the server writes back
  const [googleTarget, setGoogleTarget] = useState<ComCustomerDTO | null>(customer ?? null)
  useEffect(() => setGoogleTarget(customer ?? null), [customer, isOpen])

  const google = useCustomerGoogleSync({
    customer: googleTarget,
    onCustomerUpdated: (patch) =>
      setGoogleTarget((prev) => (prev ? { ...prev, ...patch } : prev)),
  })

  // The sheet stays mounted between customers — drop the previous Google message
  useEffect(() => {
    google.clearNotice()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customer?.idCustomer, isOpen])

  // Link picker — opened when a push matched several Google contacts
  const [linkPickerOpen, setLinkPickerOpen] = useState(false)
  useEffect(() => {
    if (google.candidates) setLinkPickerOpen(true)
  }, [google.candidates])

  // -----------------------------------------------------------------------------
  // -- Google Contact fill (create mode — copies name/phones into the form) ------
  // -----------------------------------------------------------------------------

  const [fromGooglePickerOpen, setFromGooglePickerOpen] = useState(false)
  const [filledFromGoogle, setFilledFromGoogle] = useState<string | null>(null)

  // -----------------------------------------------------------------------------
  // -- Focus helpers for Enter chain: First Name → Last Name → City → Phone 1 →
  //    Phone 2 → Customer Group → Director → Mark → TRN → Latitude → Longitude → Address → Save --
  // -----------------------------------------------------------------------------

  const firstnameRef = useRef<HTMLInputElement>(null)
  const lastnameRef = useRef<HTMLInputElement>(null)
  const addressRef = useRef<HTMLInputElement>(null)
  const cityRef = useRef<HTMLInputElement>(null)
  const phone1Ref = useRef<HTMLInputElement>(null)
  const phone2Ref = useRef<HTMLInputElement>(null)
  const customerGroupRef = useRef<HTMLSelectElement>(null)
  const directorRef = useRef<HTMLSelectElement>(null)
  const trnRef = useRef<HTMLInputElement>(null)
  const latitudeRef = useRef<HTMLInputElement>(null)
  const longitudeRef = useRef<HTMLInputElement>(null)
  const markRef = useRef<HTMLSelectElement>(null)
  const saveRef = useRef<HTMLButtonElement>(null)

  // -----------------------------------------------------------------------------
  // -- Lookups -------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const [citySuggestions, setCitySuggestions] = useState<string[]>([])
  const [lastNameSuggestions, setLastNameSuggestions] = useState<string[]>([])
  const [locating, setLocating] = useState(false)
  const [directors, setDirectors] = useState<ComResourceDTO[]>([])
  const { data: customerGroups = [], error: customerGroupsError, isLoading: customerGroupsLoading } = useCustomerGroups()

  // -----------------------------------------------------------------------------
  // -- Effects: load lookups and populate form on open ---------------------------
  // -----------------------------------------------------------------------------

  useEffect(() => {
    if (!isOpen) return
    setShowMap(false)
    setFromGooglePickerOpen(false)
    setFilledFromGoogle(null)

    // Reset form or populate from customer
    if (customer) {
      setFirstname(customer.firstname)
      setLastname(customer.lastname || '')
      // Normalize on load too — imported/legacy rows may hold "+971 50 179 811"
      // or "0506280800" and must show the canonical "+97150 6280 800" form.
      setPhone1(formatPhone(customer.phone1 || ''))
      setPhone2(formatPhone(customer.phone2 || ''))
      setCity(customer.city || '')
      setAddress(customer.address || '')
      setTrn(customer.trn || '')
      setLocLatitude(customer.locLatitude || '')
      setLocLongitude(customer.locLongitude || '')
      setMark(customer.mark || null)
      setIdGroup(customer.idGroup)
      setIdDirector(customer.idDirector || 10)
      setSale(customer.sale)
      setWork(customer.work)
      setParts(customer.parts)
      setBulk(customer.bulk)
    } else {
      setFirstname(toProperCase(initialFirstname))
      setLastname('')
      setPhone1(formatPhone(initialPhone))
      setPhone2('')
      setCity('Dhaid')
      setAddress('-')
      setTrn('')
      setLocLatitude(initialLocLatitude)
      setLocLongitude(initialLocLongitude)
      setMark(initialMark)
      setIdGroup(initialIdGroup)
      setIdDirector(10)
      setSale(true)
      setWork(true)
      setParts(true)
      setBulk(true)
      // Load default map location from localStorage
      const def = loadDefaultLocation()
      setDefaultMapLat(def.lat)
      setDefaultMapLng(def.lng)
    }
    setError(null)
    setContactCount(customer?.contactCount ?? 0)

    // Load distinct cities, last names & directors
    const load = async () => {
      try {
        const [cities, lastnames, resources] = await Promise.all([
          getDistinctCities(),
          getDistinctLastNames(),
          getComResources(),
        ])
        setCitySuggestions(cities)
        setLastNameSuggestions(lastnames)
        setDirectors(resources.filter(r => r.Director === 1))
      } catch (err) {
        console.error('Failed to load lookups:', err)
      }
    }
    load()

    // Load contact count in edit mode
    if (customer) {
      getCustomerContacts(customer.idCustomer)
        .then((contacts: ComCustomerContactDTO[]) => setContactCount(contacts.length))
        .catch(() => setContactCount(0))
    } else {
      setContactCount(0)
    }
  }, [
    isOpen,
    initialFirstname,
    initialPhone,
    initialLocLatitude,
    initialLocLongitude,
    initialIdGroup,
    initialMark,
    customer,
  ])

  // -----------------------------------------------------------------------------
  // -- Handlers: save and delete -------------------------------------------------
  // -----------------------------------------------------------------------------

  /**
   * Copy a Google contact into the create form. Nothing is written here: the user
   * reviews the name/phones and presses Save, so the regular create path (and its
   * duplicate-free defaults) still applies.
   */
  const handleGoogleFill = (candidate: GooglePickerCandidate) => {
    setFromGooglePickerOpen(false)

    if (candidate.idCustomer != null) {
      setError(
        `Customer #${candidate.idCustomer} already uses this Google contact — open it from the customer list.`
      )
      return
    }

    const { firstname: first, lastname: last } = splitGoogleContactName(candidate.displayName)
    if (!first) {
      setError('This Google contact has no name to fill in.')
      return
    }

    setFirstname(toProperCase(first))
    setLastname(toProperCase(last))
    setPhone1(formatPhone(candidate.phone ?? ''))
    setPhone2(formatPhone(candidate.phone2 ?? ''))
    setError(null)
    setFilledFromGoogle(candidate.displayName.trim())
  }

  const handleSave = async (order = false) => {
    if (!firstname.trim()) {
      setError('First name is required')
      return
    }

    try {
      setSaving(true)
      setError(null)

      const customerData = {
        sale,
        work,
        parts,
        bulk,
        mark: mark || undefined,
        firstname: firstname.trim(),
        lastname: lastname || undefined,
        address: address || undefined,
        phone1: phone1 || undefined,
        phone2: phone2 || undefined,
        idGroup,
        city: city || undefined,
        trn: trn || undefined,
        locLatitude: locLatitude || undefined,
        locLongitude: locLongitude || undefined,
        idDirector,
      }

      if (isEditMode && customer) {
        // Update existing customer
        const updated = await updateComCustomer(customer.idCustomer, customerData)
        onUpdated?.(updated)
      } else {
        // Create new customer
        const created = await createComCustomer(customerData)
        onCreated?.(created)
        // "Save & Order" hands the new record back so the caller can open the
        // Add Work Order form; a plain Save just closes.
        if (order) onSaveAndOrder?.(created)
      }
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : isEditMode ? 'Failed to update customer' : 'Failed to create customer')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!customer) return
    if (!window.confirm(`Delete "${customer.customerName || customer.firstname}"?`)) return

    try {
      setSaving(true)
      setError(null)
      await deleteComCustomer(customer.idCustomer)
      onDeleted?.(customer.idCustomer)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete customer')
    } finally {
      setSaving(false)
    }
  }

  // -----------------------------------------------------------------------------
  // -- Render --------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  // Sheet for  Edit Customer
  return (
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      {/* Sheet for  Edit Customer */}
      <SheetContent
        side="bottom"
        className={`flex ${
          halfHeight
            ? `${keyboardOpen ? 'h-[100dvh]' : 'h-[50dvh]'} bg-slate-200`
            : 'top-0 h-[100dvh] bg-background'
        } max-h-none w-full flex-col gap-0 rounded-none border-0 p-0`}
        style={halfHeight ? { backgroundColor: '#e2e8f0' } : undefined}
        onOpenAutoFocus={(e) => {
          e.preventDefault()
          firstnameRef.current?.focus()
        }}
        onInteractOutside={(event) => {
          // An outside interaction means a nested sheet owns the tap, never
          // "dismiss the form".
          // Radix also reports the tap that CLOSES a nested sheet as outside this
          // one, which used to discard the half-filled form — always prevent it.
          event.preventDefault()
        }}
      >
        {/* ====================================================================== */}
        {/* Header — title + Google fill (create) + Contact Persons            */}
        {/* ====================================================================== */}

        <SheetHeader
          className={`sticky top-0 z-10 border-b px-2 py-0 ${halfHeight ? 'bg-slate-200' : 'bg-background'}`}
          style={halfHeight ? { backgroundColor: '#e2e8f0' } : undefined}
        >
          <div className="flex items-center justify-between gap-2">
            <SheetTitle className="min-w-0 truncate text-left text-base">
              {isEditMode
                ? `IDC :  ${customer?.idCustomer ?? 'New'}`
                : 'New Customer'}
            </SheetTitle>
            <div className="flex shrink-0 items-center gap-1">
              {/* Button for Open Contact Sheet */}
              {isEditMode && customer && (
                /* Tooltip for  Contact Persons */
                <AibTooltip align="end" label="Contact persons for this customer">
                  <button
                    onClick={() => setContactSheetOpen(true)}
                    className="flex min-h-10 items-center gap-1 rounded-md bg-blue-600 px-2 py-2 text-sm font-medium text-white active:bg-blue-700"
                    aria-label="Open contact persons"
                  >
                    <Users className="h-4 w-4" />
                    {contactCount}
                  </button>
                </AibTooltip>
              )}
              {/* Button for Close */}
              <button
                onClick={onClose}
                className="flex min-h-10 min-w-10 items-center justify-center rounded-md border bg-white text-gray-600 active:bg-gray-100"
                aria-label="Close customer editor"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Row 2 (create) — fill the form from a Google contact */}
          {!isEditMode && (
            /* Button for Fill from Google Contacts */
            <button
              type="button"
              onClick={() => setFromGooglePickerOpen(true)}
              disabled={saving}
              className="mt-1 flex min-h-9 w-full items-center justify-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-2 text-sm font-medium text-blue-700 active:bg-blue-100 disabled:opacity-50"
              aria-label="Add from Google Contacts"
            >
              <UserPlus className="h-4 w-4" />
              Add from Google Contacts
            </button>
          )}

          {/* Row 2 — Google link status + Create / Refresh / Unlink */}
          {isEditMode && googleTarget && (
            <div className="mt-1 flex items-center justify-between gap-2">
              {/* Label for  Google link status */}
              <CustomerGoogleBadge customer={googleTarget} />
              {/* Google actions for  this customer */}
              <CustomerGoogleActions
                customer={googleTarget}
                busy={google.busy}
                waiting={google.sessionPhase === 'waiting'}
                disabled={saving}
                onPush={() => void google.push()}
                onPull={() => void google.pull()}
                onUnlink={() => void google.unlink()}
              />
            </div>
          )}
        </SheetHeader>

        <div
          className={`flex-1 space-y-1 overflow-y-auto px-1 py-1 pl-1 pr-1 ${halfHeight ? 'bg-slate-200' : ''}`}
          style={halfHeight ? { backgroundColor: '#e2e8f0' } : undefined}
        >
          {/* ==================================================================== */}
          {/* Error banner — save / validation message                            */}
          {/* ==================================================================== */}

          {/* Error banner */}
          {error && (
            <div className="rounded border border-red-200 bg-red-50 p-2 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* ==================================================================== */}
          {/* Notice — last Google result or failure                              */}
          {/* ==================================================================== */}

          {/* AibCard for  Google sync result */}
          {google.notice && (
            <div
              className={`flex items-start gap-2 rounded border p-2 text-sm ${
                google.notice.kind === 'success'
                  ? 'border-green-200 bg-green-50 text-green-800'
                  : 'border-red-200 bg-red-50 text-red-700'
              }`}
            >
              <Cloud className="mt-0.5 h-4 w-4 shrink-0" />
              <span className="min-w-0 flex-1">{google.notice.text}</span>
              {/* Button for Dismiss Google notice */}
              <button
                onClick={google.clearNotice}
                className="shrink-0 rounded p-0.5 text-current opacity-70 active:opacity-100"
                aria-label="Dismiss Google message"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* AibCard for  Google fill result */}
          {filledFromGoogle && (
            <div className="flex items-start gap-2 rounded border border-green-200 bg-green-50 p-2 text-sm text-green-800">
              <UserPlus className="mt-0.5 h-4 w-4 shrink-0" />
              <span className="min-w-0 flex-1">
                Filled from Google contact {filledFromGoogle} — check the details, then Save.
              </span>
              {/* Button for Dismiss Google fill message */}
              <button
                onClick={() => setFilledFromGoogle(null)}
                className="shrink-0 rounded p-0.5 text-current opacity-70 active:opacity-100"
                aria-label="Dismiss Google fill message"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Label for  Google waiting message */}
          {google.sessionPhase === 'waiting' && (
            <div className="flex items-center gap-2 rounded border border-blue-200 bg-blue-50 p-2 text-sm text-blue-800">
              <Cloud className="h-4 w-4 shrink-0 animate-pulse" />
              <span className="min-w-0 flex-1">
                Finish signing in on the Google page, then come back to this screen.
              </span>
              {/* Button for Cancel Google sign-in */}
              <button
                type="button"
                onClick={google.cancelSession}
                className="shrink-0 rounded border border-blue-300 bg-white px-2 py-1 text-xs font-medium text-blue-700 active:bg-blue-100"
                aria-label="Cancel Google sign-in"
              >
                Cancel
              </button>
            </div>
          )}

          {/* ==================================================================== */}
          {/* Identity — First Name (row 1) + Last Name (row 2)                  */}
          {/* ==================================================================== */}

          <div className="grid grid-cols-1 gap-1">
            <div className="space-y-1">
              {/* AibLabel for  First Name */}
              <AibLabel htmlFor="tab.cs.firstname">First Name *</AibLabel>
              {/* Input for  First Name */}
              <Input
                id="tab.cs.firstname"
                className={compactInputClass}
                ref={firstnameRef}
                tabIndex={1}
                value={firstname}
                onChange={(e) => setFirstname(toProperCase(e.target.value))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    lastnameRef.current?.focus()
                  }
                }}
                disabled={saving}
              />
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Last Name */}
              <AibLabel htmlFor="tab.cs.lastname">Last Name</AibLabel>
              {/* Input for  Last Name */}
              <Input
                id="tab.cs.lastname"
                className={compactInputClass}
                ref={lastnameRef}
                list="tab.cs-lastnames"
                tabIndex={2}
                value={lastname}
                onChange={(e) => setLastname(toProperCase(e.target.value))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    const match = lastNameSuggestions.find(n => n.toLowerCase().startsWith(lastname.toLowerCase()))
                    setLastname(toProperCase(match || lastname))
                    cityRef.current?.focus()
                  }
                }}
                disabled={saving}
              />
              <datalist id="tab.cs-lastnames">
                {sortByRelevance(lastNameSuggestions, lastname).map(n => (
                  <option key={n} value={n} />
                ))}
              </datalist>
            </div>
          </div>

          {/* ==================================================================== */}
          {/* Contact — Phone 1 | Phone 2 | City | TRN                             */}
          {/* ==================================================================== */}

          <div className="grid grid-cols-2 gap-1">
            <div className="space-y-1.5">
              {/* AibLabel for  City */}
              <AibLabel htmlFor="tab.cs.city">City</AibLabel>
              {/* Input for  City */}
              <Input
                id="tab.cs.city"
                className={compactInputClass}
                ref={cityRef}
                list="tab.cs-cities"
                tabIndex={4}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    const match = citySuggestions.find(c => c.toLowerCase().startsWith(city.toLowerCase()))
                    setCity(match || city)
                    phone1Ref.current?.focus()
                  }
                }}
                disabled={saving}
              />
              <datalist id="tab.cs-cities">
                {sortByRelevance(citySuggestions, city).map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            <div className="space-y-1">
              {/* AibLabel for  TRN */}
              <AibLabel htmlFor="tab.cs.trn">TRN</AibLabel>
              {/* Input for  TRN */}
              <Input
                id="tab.cs.trn"
                className={compactInputClass}
                ref={trnRef}
                tabIndex={10}
                value={trn}
                onChange={(e) => setTrn(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); latitudeRef.current?.focus() } }}
                disabled={saving}
              />
            </div>

            <div className="space-y-1">
              {/* Card for  Phone 1 label with Call and WhatsApp icons */}
              <div className="flex items-center justify-between gap-1">
                {/* AibLabel for  Phone 1 */}
                <AibLabel htmlFor="tab.cs.phone1">Phone 1</AibLabel>
                <div className="flex items-center gap-1.5">
                  {/* Button for  Call Phone 1 */}
                  <button
                    type="button"
                    onClick={() => {
                      const digits = phone1.replace(/\D/g, '')
                      if (digits) window.location.href = `tel:${digits}`
                    }}
                    aria-label="Call Phone 1"
                    aria-disabled={!phone1.replace(/\D/g, '')}
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-sky-600 bg-sky-600 text-white shadow-sm transition-colors hover:bg-sky-700 active:bg-sky-800 ${
                      phone1.replace(/\D/g, '') ? '' : 'pointer-events-none opacity-40'
                    }`}
                  >
                    <Phone className="h-3 w-3 shrink-0" />
                  </button>
                  {/* Button for  WhatsApp Phone 1 */}
                  <button
                    type="button"
                    onClick={() => {
                      const href = whatsappHrefOf(phone1)
                      if (href) window.open(href, '_blank', 'noopener,noreferrer')
                    }}
                    aria-label="WhatsApp Phone 1"
                    aria-disabled={!whatsappHrefOf(phone1)}
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-green-600 text-white shadow-sm transition-colors hover:bg-green-700 active:bg-green-800 ${
                      whatsappHrefOf(phone1) ? '' : 'pointer-events-none opacity-40'
                    }`}
                  >
                    <AibIconWhatsApp className="h-3 w-3 shrink-0" />
                  </button>
                </div>
              </div>
              {/* Input for  Phone 1 */}
              <Input
                id="tab.cs.phone1"
                className={compactInputClass}
                ref={phone1Ref}
                type="tel"
                inputMode="tel"
                tabIndex={5}
                value={phone1}
                onChange={(e) => setPhone1(formatPhone(e.target.value))}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); phone2Ref.current?.focus() } }}
                disabled={saving}
              />
            </div>

            <div className="space-y-1">
              {/* Card for  Phone 2 label with Call and WhatsApp icons */}
              <div className="flex items-center justify-between gap-1">
                {/* AibLabel for  Phone 2 */}
                <AibLabel htmlFor="tab.cs.phone2">Phone 2</AibLabel>
                <div className="flex items-center gap-1">
                  {/* Button for  Call Phone 2 */}
                  <button
                    type="button"
                    onClick={() => {
                      const digits = phone2.replace(/\D/g, '')
                      if (digits) window.location.href = `tel:${digits}`
                    }}
                    aria-label="Call Phone 2"
                    aria-disabled={!phone2.replace(/\D/g, '')}
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-sky-600 bg-sky-600 text-white shadow-sm transition-colors hover:bg-sky-700 active:bg-sky-800 ${
                      phone2.replace(/\D/g, '') ? '' : 'pointer-events-none opacity-40'
                    }`}
                  >
                    <Phone className="h-3 w-3 shrink-0" />
                  </button>
                  {/* Button for  WhatsApp Phone 2 */}
                  <button
                    type="button"
                    onClick={() => {
                      const href = whatsappHrefOf(phone2)
                      if (href) window.open(href, '_blank', 'noopener,noreferrer')
                    }}
                    aria-label="WhatsApp Phone 2"
                    aria-disabled={!whatsappHrefOf(phone2)}
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-green-600 text-white shadow-sm transition-colors hover:bg-green-700 active:bg-green-800 ${
                      whatsappHrefOf(phone2) ? '' : 'pointer-events-none opacity-40'
                    }`}
                  >
                    <AibIconWhatsApp className="h-3 w-3 shrink-0" />
                  </button>
                </div>
              </div>
              {/* Input for  Phone 2 */}
              <Input
                className={compactInputClass}
                id="tab.cs.phone2"
                ref={phone2Ref}
                type="tel"
                inputMode="tel"
                tabIndex={6}
                value={phone2}
                onChange={(e) => setPhone2(formatPhone(e.target.value))}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); customerGroupRef.current?.focus() } }}
                disabled={saving}
              />
            </div>
          </div>

          <div className="space-y-1">
            {/* AibLabel for  Customer Group */}
            <AibLabel htmlFor="tab.cs.customerGroup">Customer Group</AibLabel>
            {/* Select for  Customer Group */}
            <select
              id="tab.cs.customerGroup"
              ref={customerGroupRef}
              tabIndex={7}
              className="customer-group-select w-full bg-background text-sm"
              value={idGroup}
              onChange={(e) => setIdGroup(Number(e.target.value))}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); directorRef.current?.focus() } }}
              disabled={saving || customerGroupsLoading}
            >
              {customerGroups.map((group) => (
                <option key={group.idGroup} value={group.idGroup}>{group.groupName}</option>
              ))}
            </select>
            {customerGroupsError && (
              <p className="text-xs text-destructive" role="alert">Failed to load customer groups.</p>
            )}
          </div>

          {/* ==================================================================== */}
          {/* Director | Mark — native selects (one row)                           */}
          {/* ==================================================================== */}

          <div className="grid grid-cols-2 gap-1">
            {/* Card for  Director field */}
            <div className="space-y-1">
              {/* AibLabel for  Director */}
              <AibLabel htmlFor="tab.cs.director">Director</AibLabel>
              {/* Select for  Director */}
              <select
                id="tab.cs.director"
                ref={directorRef}
                tabIndex={8}
                className={compactSelectClass}
                value={idDirector}
                onChange={(e) => setIdDirector(Number(e.target.value))}
                onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); (e.target as HTMLSelectElement).showPicker() } else if (e.key === 'Enter') { e.preventDefault(); markRef.current?.focus() } }}
                disabled={saving}
              >
                {directors.map((d) => (
                  <option key={d.idResources} value={d.idResources}>{d.resourceName}</option>
                ))}
              </select>
            </div>
            {/* Card for  Mark field */}
            <div className="space-y-1">
              {/* AibLabel for  Mark */}
              <AibLabel htmlFor="tab.cs.mark">Mark</AibLabel>
              {/* Select for  Mark */}
              <select
                id="tab.cs.mark"
                ref={markRef}
                tabIndex={9}
                className={compactSelectClass}
                value={mark || ''}
                onChange={(e) => setMark(e.target.value || null)}
                onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); (e.target as HTMLSelectElement).showPicker() } else if (e.key === 'Enter') { e.preventDefault(); trnRef.current?.focus() } }}
                disabled={saving}
              >
                <option value="">Select rating</option>
                {MARK_RATING_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* ==================================================================== */}
          {/* Location — Latitude | Longitude + map                               */}
          {/* ==================================================================== */}

          <div className="grid grid-cols-2 gap-1">
            <div className="space-y-1">
              {/* AibLabel for  Latitude */}
              <AibLabel htmlFor="tab.cs.latitude">Latitude</AibLabel>
              {/* Input for  Latitude */}
              <Input
                className={compactInputClass}
                id="tab.cs.latitude"
                ref={latitudeRef}
                tabIndex={11}
                type="number"
                inputMode="decimal"
                step="any"
                value={locLatitude}
                onChange={(e) => setLocLatitude(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); longitudeRef.current?.focus() } }}
                disabled={saving}
              />
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Longitude */}
              <AibLabel htmlFor="tab.cs.longitude">Longitude</AibLabel>
              {/* Input for  Longitude */}
              <Input
                className={compactInputClass}
                id="tab.cs.longitude"
                ref={longitudeRef}
                tabIndex={12}
                type="number"
                inputMode="decimal"
                step="any"
                value={locLongitude}
                onChange={(e) => setLocLongitude(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addressRef.current?.focus() } }}
                disabled={saving}
              />
            </div>

            {/* Map: click to set Latitude / Longitude */}
            <div className="col-span-2 space-y-1">
              {/* Button for Toggle Map */}
              <button
                type="button"
                onClick={() => setShowMap((value) => !value)}
                className="min-h-10 w-full rounded-md border bg-white px-3 py-2 text-sm font-medium text-gray-700 active:bg-gray-100"
              >
                {showMap ? 'Hide map' : 'Show map to pick location'}
              </button>

              {/* AibMapGoogle for  Location */}
              {showMap && (
                <AibMapGoogle
                  lat={locLatitude}
                  lng={locLongitude}
                  onChange={(lat, lng) => { setLocLatitude(lat); setLocLongitude(lng) }}
                  defaultCenter={
                    !isEditMode && !locLatitude && !locLongitude && defaultMapLat && defaultMapLng
                      ? { lat: Number(defaultMapLat), lng: Number(defaultMapLng) }
                      : undefined
                  }
                />
              )}
            </div>
          </div>

          {/* ==================================================================== */}
          {/* Default location — lat / lng + Use Current / Direction / Share       */}
          {/* ==================================================================== */}

          {/* Default map location (client only) */}
          <div className="space-y-1">
            <div className="grid grid-cols-2 gap-1">
              {/* Input for  Default Lat */}
              <Input
                className={compactInputClass}
                placeholder="Default Lat"
                type="number"
                inputMode="decimal"
                step="any"
                value={defaultMapLat}
                onChange={(e) => setDefaultMapLat(e.target.value)}
                onBlur={() => saveDefaultLocation(defaultMapLat, defaultMapLng)}
                disabled={saving}
              />
              {/* Input for  Default Lng */}
              <Input
                className={compactInputClass}
                placeholder="Default Lng"
                type="number"
                inputMode="decimal"
                step="any"
                value={defaultMapLng}
                onChange={(e) => setDefaultMapLng(e.target.value)}
                onBlur={() => saveDefaultLocation(defaultMapLat, defaultMapLng)}
                disabled={saving}
              />
            </div>
            <div className="grid grid-cols-3 gap-1">
              {/* Button for  Use Current Location */}
              <button
                type="button"
                onClick={() => {
                  if (!navigator.geolocation) {
                    toast.error('Location is not supported on this device.')
                    return
                  }
                  setLocating(true)
                  navigator.geolocation.getCurrentPosition(
                    (pos) => {
                      setLocating(false)
                      const lat = pos.coords.latitude.toFixed(6)
                      const lng = pos.coords.longitude.toFixed(6)
                      setDefaultMapLat(lat)
                      setDefaultMapLng(lng)
                      saveDefaultLocation(lat, lng)
                      // Fill the record's Latitude/Longitude too, so Update saves the location
                      setLocLatitude(lat)
                      setLocLongitude(lng)
                    },
                    (err) => {
                      setLocating(false)
                      toast.error(
                        err.code === 1
                          ? 'Location permission denied — allow Location for WasRef in Android settings.'
                          : err.code === 3
                            ? 'Location request timed out — turn on GPS and try again.'
                            : 'Location unavailable — turn on GPS / Location and try again.',
                      )
                    },
                    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
                  )
                }}
                disabled={saving || locating}
                className="min-h-10 rounded-md bg-blue-600 px-2 py-2 text-xs font-medium text-white active:bg-blue-700 disabled:opacity-60"
              >
                {locating ? 'Locating…' : 'Use Current'}
              </button>
              {/* Button for  Direction */}
              <button
                type="button"
                onClick={() => {
                  if (!defaultMapLat || !defaultMapLng || !locLatitude || !locLongitude) return
                  const url = `https://www.google.com/maps/dir/${defaultMapLat},${defaultMapLng}/${locLatitude},${locLongitude}`
                  window.open(url, '_blank')
                }}
                disabled={saving || !defaultMapLat || !defaultMapLng || !locLatitude || !locLongitude}
                className="min-h-10 rounded-md bg-green-600 px-2 py-2 text-xs font-medium text-white active:bg-green-700 disabled:opacity-50"
              >
                Direction
              </button>
              {/* Button for  Share */}
              <button
                type="button"
                onClick={() => {
                  if (!defaultMapLat || !defaultMapLng || !locLatitude || !locLongitude) return
                  const url = `https://www.google.com/maps/dir/${defaultMapLat},${defaultMapLng}/${locLatitude},${locLongitude}`
                  const msg = encodeURIComponent(`Direction: ${url}`)
                  window.open(`https://wa.me/?text=${msg}`, '_blank')
                }}
                disabled={saving || !defaultMapLat || !defaultMapLng || !locLatitude || !locLongitude}
                className="min-h-10 rounded-md bg-green-500 px-2 py-2 text-xs font-medium text-white active:bg-green-600 disabled:opacity-50"
              >
                Share
              </button>
            </div>
          </div>

          {/* ==================================================================== */}
          {/* Contact — Address (last field, full width)                          */}
          {/* ==================================================================== */}

          {/* Card for  Address field */}
          <div className="space-y-1">
            {/* AibLabel for  Address */}
            <AibLabel htmlFor="tab.cs.address">Address</AibLabel>
            {/* Input for  Address */}
            <Input
              id="tab.cs.address"
              className={compactInputClass}
              ref={addressRef}
              tabIndex={13}
              value={address}
              onChange={(e) => setAddress(toProperCase(e.target.value))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  saveRef.current?.focus()
                }
              }}
              disabled={saving}
            />
          </div>

          {/* ==================================================================== */}
          {/* Flags — Sale / Work / Parts / Bulk (one row)                         */}
          {/* ==================================================================== */}

          <div className="grid grid-cols-4 gap-1">
            <div className="flex items-center justify-center gap-1.5 rounded-md border px-1 py-1">
              {/* AibLabel for  Sale */}
              <AibLabel>Sale</AibLabel>
              {/* Checkbox for  Sale */}
              <Checkbox checked={sale} onCheckedChange={(c) => setSale(!!c)} disabled={saving} />
            </div>
            <div className="flex items-center justify-center gap-1.5 rounded-md border px-1 py-1">
              {/* AibLabel for  Work */}
              <AibLabel>Work</AibLabel>
              {/* Checkbox for  Work */}
              <Checkbox checked={work} onCheckedChange={(c) => setWork(!!c)} disabled={saving} />
            </div>
            <div className="flex items-center justify-center gap-1.5 rounded-md border px-1 py-1">
              {/* AibLabel for  Parts */}
              <AibLabel>Parts</AibLabel>
              {/* Checkbox for  Parts */}
              <Checkbox checked={parts} onCheckedChange={(c) => setParts(!!c)} disabled={saving} />
            </div>
            <div className="flex items-center justify-center gap-1.5 rounded-md border px-1 py-1">
              {/* AibLabel for  Bulk */}
              <AibLabel>Bulk</AibLabel>
              {/* Checkbox for  Bulk */}
              <Checkbox checked={bulk} onCheckedChange={(c) => setBulk(!!c)} disabled={saving} />
            </div>
          </div>
        </div>

        {/* ====================================================================== */}
        {/* Footer — Delete | Cancel | Save                                      */}
        {/* ====================================================================== */}

        <div
          className={`sticky bottom-0 z-10 flex gap-2 border-t px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] ${halfHeight ? 'bg-slate-200' : 'bg-background'}`}
          style={halfHeight ? { backgroundColor: '#e2e8f0' } : undefined}
        >
          {/* Button for Delete Customer */}
          {isEditMode && allowDelete && (
            <button
              onClick={handleDelete}
              disabled={saving}
              className="flex min-h-11 items-center justify-center gap-1 rounded-md bg-red-600 px-3 py-2 text-sm font-medium text-white active:bg-red-700 disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          )}
          {/* Button for Cancel */}
          <button
            onClick={onClose}
            disabled={saving}
            className="min-h-11 flex-1 rounded-md border bg-white px-3 py-2 text-sm font-medium text-gray-700 active:bg-gray-100 disabled:opacity-50"
          >
            Cancel
          </button>
          {/* Button for Save */}
          <button
            ref={saveRef}
            onClick={() => void handleSave()}
            disabled={saving}
            className="min-h-11 flex-1 rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white active:bg-blue-700 disabled:opacity-50"
          >
            {saving ? 'Saving...' : isEditMode ? 'Update' : 'Save'}
          </button>
          {/* Button for Save & Order — create mode, opens the Work Order form after saving */}
          {!isEditMode && onSaveAndOrder && (
            <button
              onClick={() => void handleSave(true)}
              disabled={saving}
              className="min-h-11 flex-1 whitespace-nowrap rounded-md bg-emerald-600 px-2 py-2 text-xs font-semibold text-white active:bg-emerald-700 disabled:opacity-50"
            >
              Save &amp; Order
            </button>
          )}
        </div>
      </SheetContent>

      {/* ======================================================================== */}
      {/* Contact persons sheet — TabCustomerContactSheet (edit mode only)        */}
      {/* ======================================================================== */}

      {/* Contact Persons Sheet (edit mode only) */}
      {customer && (
        <TabCustomerContactSheet
          isOpen={contactSheetOpen}
          onClose={() => setContactSheetOpen(false)}
          idCustomer={customer.idCustomer}
          onContactsChanged={(count) => setContactCount(count)}
        />
      )}

      {/* ======================================================================== */}
      {/* Google fill picker — copy a Google contact into the create form          */}
      {/* ======================================================================== */}

      {/* Sheet for  Add from Google Contacts */}
      {!isEditMode && (
        <GoogleContactsPicker
          isOpen={fromGooglePickerOpen}
          heading="Add a customer from Google Contacts"
          pickHint="Fill this form from this Google contact"
          busy={google.busy}
          onLoad={google.loadGoogleContacts}
          onLoadCustomers={getComCustomers}
          onPick={handleGoogleFill}
          onOpenCustomer={
            onEditCustomer
              ? (idCustomer) => {
                  setFromGooglePickerOpen(false)
                  onEditCustomer(idCustomer)
                }
              : undefined
          }
          onClose={() => setFromGooglePickerOpen(false)}
        />
      )}

      {/* ======================================================================== */}
      {/* Google picker — choose which Google contact this customer maps to       */}
      {/* ======================================================================== */}

      <GoogleContactsPicker
        isOpen={linkPickerOpen}
        heading={google.candidates?.heading}
        presetCandidates={google.candidates?.list}
        busy={google.busy}
        onLoad={google.loadGoogleContacts}
        onLoadCustomers={getComCustomers}
        onPick={(candidate) => void google.link(candidate.resourceName)}
        onClose={() => {
          setLinkPickerOpen(false)
          google.dismissCandidates()
        }}
      />
    </Sheet>
  )
}
