//#region web/src/features/Com/Customer/Lap/LapCustomerSheet/LapCustomerSheet.tsx
/**
 * LapCustomerSheet — Side panel for creating or editing a customer.
 * - Create mode: Opens when the user types a non-matching name in the customer combobox.
 * - Edit mode: Opens when the user double-clicks a selected customer.
 * Mirrors SupplierSheet (with Director — customers use a director resource).
 *
 * Hierarchy:
 *   Sheet root (right panel, sm:max-w-2xl)
 *     ├─ Header        → title (Customer ID / Create New) + Contact Persons button + Save
 *     ├─ Error banner  → validation / API message
 *     ├─ Form card
 *     │   ├─ Row 1     → First Name | Last Name
 *     │   ├─ Row 2     → Address | City
 *     │   ├─ Row 3     → Phone 1 | Phone 2 | Customer Group | Director | TRN
 *     │   ├─ Row 4     → Latitude | Longitude
 *     │   ├─ Row 5     → Sale / Work / Parts / Bulk checkboxes + Mark
 *     │   └─ Map       → AibMapGoogle + default location row (lat / lng / Use Current / Direction / Share)
 *     └─ Contact sheet → LapCustomerContactSheet (edit mode only)
 *
 * Enter chain:
 *   First Name → Last Name → Address → City → Phone 1 → Phone 2 → Customer Group → Director
 *   (ArrowDown opens the picker) → TRN → Latitude → Longitude → Mark → Save/Update (= sheet closes on success)
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useEffect, useState, useRef } from 'react'
import { toast } from 'sonner'
import { Users } from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AibLabel } from '@/core/AibComponents/Aiblabel'
import { AibButtonSave } from '@/core/AibComponents/AibButton'
import { AibMapGoogle } from '@/core/AibComponents/AibMapGoogle'
import { formatPhone } from '@/lib/format'
import type { ComCustomerDTO, ComCustomerContactDTO } from '../../Customer.types'
import { createComCustomer, updateComCustomer, getDistinctCities, getDistinctLastNames, getCustomerContacts } from '../../Customer.api'
import { getComResources } from '../../../Resources/Resources.api'
import type { ComResourceDTO } from '../../../Resources/Resources.types'
import { LapCustomerContactSheet } from './LapCustomerContactSheet'
import { useCustomerGroups } from '../../hooks/useCustomers'

// -------------------------------------------------------------------------------
// -- Types ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface CustomerSheetProps {
  isOpen: boolean
  onClose: () => void
  onCreated?: (newCustomerId: number) => void
  onUpdated?: (customerId: number) => void
  initialFirstname?: string
  customer?: ComCustomerDTO | null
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
// -- LapCustomerSheet -----------------------------------------------------------
// -------------------------------------------------------------------------------

export function LapCustomerSheet({
  isOpen,
  onClose,
  onCreated,
  onUpdated,
  initialFirstname = '',
  customer = null,
}: CustomerSheetProps) {
  const isEditMode = !!customer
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

  // -----------------------------------------------------------------------------
  // -- UI state ------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [contactSheetOpen, setContactSheetOpen] = useState(false)
  const [contactCount, setContactCount] = useState(0)

  // -----------------------------------------------------------------------------
  // -- Focus helpers for Enter chain: First Name → Last Name → Address → City →
  //    Phone 1 → Phone 2 → Customer Group → Director → TRN → Latitude → Longitude → Mark → Save --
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
  const markRef = useRef<HTMLButtonElement>(null)
  const saveRef = useRef<HTMLButtonElement>(null)

  // -----------------------------------------------------------------------------
  // -- Lookups -------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const [citySuggestions, setCitySuggestions] = useState<string[]>([])
  const [lastNameSuggestions, setLastNameSuggestions] = useState<string[]>([])
  const [directors, setDirectors] = useState<ComResourceDTO[]>([])
  const { data: customerGroups = [], error: customerGroupsError, isLoading: customerGroupsLoading } = useCustomerGroups()

  // -----------------------------------------------------------------------------
  // -- Effects: load lookups and populate form on open ---------------------------
  // -----------------------------------------------------------------------------

  useEffect(() => {
    if (!isOpen) return

    // Reset form or populate from customer
    if (customer) {
      setFirstname(customer.firstname)
      setLastname(customer.lastname || '')
      setPhone1(customer.phone1 || '')
      setPhone2(customer.phone2 || '')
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
      setPhone1('')
      setPhone2('')
      setCity('Dhaid')
      setAddress('-')
      setTrn('')
      setLocLatitude('')
      setLocLongitude('')
      setMark('2')
      setIdGroup(1)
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
  }, [isOpen, initialFirstname, customer])

  // -----------------------------------------------------------------------------
  // -- Handlers: save ------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const handleSave = async () => {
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
        onUpdated?.(updated.idCustomer)
      } else {
        // Create new customer
        const created = await createComCustomer(customerData)
        onCreated?.(created.idCustomer)
      }
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : isEditMode ? 'Failed to update customer' : 'Failed to create customer')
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
        side="right"
        className="sm:max-w-2xl overflow-y-auto pt-0 pb-0 "
        onOpenAutoFocus={(e) => {
          e.preventDefault()
          firstnameRef.current?.focus()
        }}
      >
        <SheetHeader>
          {/* ================================================================== */}
          {/* Header — title + Contact Persons + Save                             */}
          {/* ================================================================== */}

          <div className="flex pt-1 items-center justify-between gap-2 pr-8">
            <SheetTitle>
              {isEditMode
                ? `Customer ID : ${customer?.idCustomer ?? '(new)'}`
                : 'Create New Customer'}
            </SheetTitle>
            <div className="flex items-center gap-2">
              {/* Button for Open Contact Sheet */}
              {isEditMode && customer && (
                <button
                  onClick={() => setContactSheetOpen(true)}
                  className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 flex items-center gap-1 text-sm"
                >
                  <Users className="h-4 w-4" />
                  Contact Persons ({contactCount})
                </button>
              )}
              {/* AibButton for  Save */}
              <AibButtonSave
                ref={saveRef}
                onClick={handleSave}
                saving={saving}
                hasUnsavedChanges={true}
              />
            </div>
          </div>
        </SheetHeader>

        {/* ====================================================================== */}
        {/* Error banner — save / validation message                             */}
        {/* ====================================================================== */}

        {/* Error banner */}
        {error && (
          <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
            {error}
          </div>
        )}

        {/* ====================================================================== */}
        {/* Form card — customer fields, flags and map                           */}
        {/* ====================================================================== */}

        {/* Form card */}
        {/* Card for  Form */}
        <Card className="mt-4 pb-0 bg-white shadow-sm border border-gray-200">
          <CardContent className="pt-1 pb-2 ">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-2 gap-2">
              {/* Row 1: First Name, Last Name */}
              <div className="space-y-1">
                {/* AibLabel for  First Name */}
                <AibLabel htmlFor="cs.firstname">First Name *</AibLabel>
                {/* Input for  First Name */}
                <Input
                  id="cs.firstname"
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
                <AibLabel htmlFor="cs.lastname">Last Name</AibLabel>
                {/* Input for  Last Name */}
                <Input
                  id="cs.lastname"
                  ref={lastnameRef}
                  list="cs-lastnames"
                  tabIndex={2}
                  value={lastname}
                  onChange={(e) => setLastname(toProperCase(e.target.value))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      const match = lastNameSuggestions.find(n => n.toLowerCase().startsWith(lastname.toLowerCase()))
                      setLastname(toProperCase(match || lastname))
                      addressRef.current?.focus()
                    }
                  }}
                  disabled={saving}
                />
                <datalist id="cs-lastnames">
                  {sortByRelevance(lastNameSuggestions, lastname).map(n => (
                    <option key={n} value={n} />
                  ))}
                </datalist>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-2 gap-2">
              {/* Row 2: Address, City */}
              <div className="space-y-1">
                {/* AibLabel for  Address */}
                <AibLabel htmlFor="cs.address">Address</AibLabel>
                {/* Input for  Address */}
                <Input
                  id="cs.address"
                  ref={addressRef}
                  tabIndex={3}
                  value={address}
                  onChange={(e) => setAddress(toProperCase(e.target.value))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      cityRef.current?.focus()
                    }
                  }}
                  disabled={saving}
                />
              </div>

              <div className="space-y-1">
                {/* AibLabel for  City */}
                <AibLabel htmlFor="cs.city">City</AibLabel>
                {/* Input for  City */}
                <Input
                  id="cs.city"
                  ref={cityRef}
                  list="cs-cities"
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
                <datalist id="cs-cities">
                  {sortByRelevance(citySuggestions, city).map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-2">
              {/* Row 3: Phone 1, Phone 2, Customer Group, Director and TRN */}
              <div className="space-y-1">
                {/* AibLabel for  Phone 1 */}
                <AibLabel htmlFor="cs.phone1">Phone 1</AibLabel>
                {/* Input for  Phone 1 */}
                <Input
                  id="cs.phone1"
                  ref={phone1Ref}
                  tabIndex={5}
                  value={phone1}
                  onChange={(e) => setPhone1(formatPhone(e.target.value))}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); phone2Ref.current?.focus() } }}
                  disabled={saving}
                />
              </div>

              <div className="space-y-1">
                {/* AibLabel for  Phone 2 */}
                <AibLabel htmlFor="cs.phone2">Phone 2</AibLabel>
                {/* Input for  Phone 2 */}
                <Input
                  id="cs.phone2"
                  ref={phone2Ref}
                  tabIndex={6}
                  value={phone2}
                  onChange={(e) => setPhone2(formatPhone(e.target.value))}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); customerGroupRef.current?.focus() } }}
                  disabled={saving}
                />
              </div>

              <div className="space-y-1">
                {/* AibLabel for  Customer Group */}
                <AibLabel htmlFor="cs.customerGroup">Customer Group</AibLabel>
                {/* Select for  Customer Group */}
                <select
                  id="cs.customerGroup"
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

              <div className="space-y-1">
                {/* AibLabel for  Director */}
                <AibLabel htmlFor="cs.director">Director</AibLabel>
                {/* Select for  Director */}
                <select
                  id="cs.director"
                  ref={directorRef}
                  tabIndex={8}
                  className="w-full h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm disabled:cursor-not-allowed disabled:opacity-50"
                  value={idDirector}
                  onChange={(e) => setIdDirector(Number(e.target.value))}
                  onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); (e.target as HTMLSelectElement).showPicker() } else if (e.key === 'Enter') { e.preventDefault(); trnRef.current?.focus() } }}
                  disabled={saving}
                >
                  {directors.map((d) => (
                    <option key={d.idResources} value={d.idResources}>{d.resourceName}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                {/* AibLabel for  TRN */}
                <AibLabel htmlFor="cs.trn">TRN</AibLabel>
                {/* Input for  TRN */}
                <Input
                  id="cs.trn"
                  ref={trnRef}
                  tabIndex={9}
                  value={trn}
                  onChange={(e) => setTrn(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); latitudeRef.current?.focus() } }}
                  disabled={saving}
                />
              </div>

              {/* Row 4: Latitude, Longitude */}
              <div className="space-y-1">
                {/* AibLabel for  Latitude */}
                <AibLabel htmlFor="cs.latitude">Latitude</AibLabel>
                {/* Input for  Latitude */}
                <Input
                  id="cs.latitude"
                  ref={latitudeRef}
                  tabIndex={10}
                  type="number"
                  step="any"
                  value={locLatitude}
                  onChange={(e) => setLocLatitude(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); longitudeRef.current?.focus() } }}
                  disabled={saving}
                />
              </div>

              <div className="space-y-1">
                {/* AibLabel for  Longitude */}
                <AibLabel htmlFor="cs.longitude">Longitude</AibLabel>
                {/* Input for  Longitude */}
                <Input
                  id="cs.longitude"
                  ref={longitudeRef}
                  tabIndex={11}
                  type="number"
                  step="any"
                  value={locLongitude}
                  onChange={(e) => setLocLongitude(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); markRef.current?.focus() } }}
                  disabled={saving}
                />
              </div>

              {/* Row 5: Sale, Work, Parts, Bulk, Mark */}
              <div className="pt-2 flex items-center gap-4 col-span-full">
                <div className="flex items-center gap-2">
                  {/* AibLabel for  Sale */}
                  <AibLabel>Sale</AibLabel>
                  {/* Checkbox for  Sale */}
                  <Checkbox checked={sale} onCheckedChange={(c) => setSale(!!c)} disabled={saving} />
                </div>
                <div className="flex items-center gap-2">
                  {/* AibLabel for  Work */}
                  <AibLabel>Work</AibLabel>
                  {/* Checkbox for  Work */}
                  <Checkbox checked={work} onCheckedChange={(c) => setWork(!!c)} disabled={saving} />
                </div>
                <div className="flex items-center gap-2">
                  {/* AibLabel for  Parts */}
                  <AibLabel>Parts</AibLabel>
                  {/* Checkbox for  Parts */}
                  <Checkbox checked={parts} onCheckedChange={(c) => setParts(!!c)} disabled={saving} />
                </div>
                <div className="flex items-center gap-2">
                  {/* AibLabel for  Bulk */}
                  <AibLabel>Bulk</AibLabel>
                  {/* Checkbox for  Bulk */}
                  <Checkbox checked={bulk} onCheckedChange={(c) => setBulk(!!c)} disabled={saving} />
                </div>
                <div className="flex items-center gap-2 ml-auto">
                  {/* AibLabel for  Mark */}
                  <AibLabel>Mark</AibLabel>
                  {/* Select for  Mark */}
                  <Select value={mark || ''} onValueChange={(v) => setMark(v)} disabled={saving}>
                    <SelectTrigger id="cs.mark" ref={markRef} tabIndex={12} className="w-[180px]" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); saveRef.current?.focus() } }}>
                      <SelectValue placeholder="Select rating" />
                    </SelectTrigger>
                    <SelectContent>
                      {MARK_RATING_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value} className={opt.color}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* ================================================================ */}
              {/* Map — click to set Latitude / Longitude                         */}
              {/* ================================================================ */}

              {/* Map: click to set Latitude / Longitude */}
              <div className="pt-1 col-span-full space-y-1">
                {/* AibMapGoogle for  Location */}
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
              </div>

              {/* ================================================================ */}
              {/* Default location row — lat / lng + Use Current / Direction / Share */}
              {/* ================================================================ */}

              {/* Default map location (client only) */}
              <div className="pt-1 col-span-full flex items-center gap-2">
                {/* Input for  Default Lat */}
                <Input
                  placeholder="Default Lat"
                  type="number"
                  step="any"
                  value={defaultMapLat}
                  onChange={(e) => setDefaultMapLat(e.target.value)}
                  onBlur={() => saveDefaultLocation(defaultMapLat, defaultMapLng)}
                  disabled={saving}
                  className="w-1/6"
                />
                {/* Input for  Default Lng */}
                <Input
                  placeholder="Default Lng"
                  type="number"
                  step="any"
                  value={defaultMapLng}
                  onChange={(e) => setDefaultMapLng(e.target.value)}
                  onBlur={() => saveDefaultLocation(defaultMapLat, defaultMapLng)}
                  disabled={saving}
                  className="w-1/6"
                />
                {/* Button for  Use Current Location */}
                <button
                  type="button"
                  onClick={() => {
                    if (!navigator.geolocation) {
                      toast.error('Location is not supported on this device.')
                      return
                    }
                    navigator.geolocation.getCurrentPosition(
                      (pos) => {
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
                        toast.error(
                          err.code === 1
                            ? 'Location permission denied — allow Location for WasRef in browser/device settings.'
                            : err.code === 3
                              ? 'Location request timed out — turn on GPS and try again.'
                              : 'Location unavailable — turn on GPS / Location and try again.',
                        )
                      },
                      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
                    )
                  }}
                  disabled={saving}
                  className="px-3 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600 whitespace-nowrap"
                >
                  Use Current Location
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
                  className="px-3 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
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
                  className="px-3 py-1 text-xs bg-green-500 text-white rounded hover:bg-green-600 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Share
                </button>
              </div>
            </div>
          </CardContent>
        </Card>
      </SheetContent>

      {/* ======================================================================== */}
      {/* Contact persons sheet — LapCustomerContactSheet (edit mode only)       */}
      {/* ======================================================================== */}

      {/* Contact Persons Sheet (edit mode only) */}
      {customer && (
        <LapCustomerContactSheet
          isOpen={contactSheetOpen}
          onClose={() => setContactSheetOpen(false)}
          idCustomer={customer.idCustomer}
          onContactsChanged={(count) => setContactCount(count)}
        />
      )}
    </Sheet>
  )
}
