//#region web/src/features/Com/Supplier/SupplierSheet/SupplierSheet.tsx
/**
 * SupplierSheet — Side panel for creating or editing a supplier.
 * - Create mode: Opens when the user types a non-matching name in the supplier combobox.
 * - Edit mode: Opens when the user double-clicks a selected supplier.
 * Mirrors CustomerSheet (with Director — suppliers use a director resource).
 */
//#endregion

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
import { isNativePlatform } from '@/core/lib/Aib.env'
import type { ComSupplierDTO, ComSupplierContactDTO } from '../Supplier.types'
import { createComSupplier, updateComSupplier, getDistinctCities, getSupplierContacts } from '../Supplier.api'
import { getComResources } from '../../Resources/Resources.api'
import type { ComResourceDTO } from '../../Resources/Resources.types'
import { SupplierContactSheet } from './SupplierContactSheet'

// -- Types ---------------------------------------------------------------------

interface SupplierSheetProps {
  isOpen: boolean
  onClose: () => void
  onCreated?: (newSupplierId: number) => void
  onUpdated?: (supplierId: number) => void
  initialFirstName?: string
  supplier?: ComSupplierDTO | null
}

// -- Constants -----------------------------------------------------------------

const MARK_RATING_OPTIONS = [
  { value: '1', label: '1 - Premium', color: 'text-green-600' },
  { value: '2', label: '2 - Good', color: 'text-blue-600' },
  { value: '3', label: '3 - Risky', color: 'text-yellow-600' },
  { value: '4', label: '4 - Bad', color: 'text-red-600' },
] as const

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

// -- Default location (client-only, localStorage) ----------------------------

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

// -- Component -----------------------------------------------------------------

export function SupplierSheet({
  isOpen,
  onClose,
  onCreated,
  onUpdated,
  initialFirstName = '',
  supplier = null,
}: SupplierSheetProps) {
  const isEditMode = !!supplier
  // -- Form state --
  const [firstname, setFirstname] = useState(initialFirstName)
  const [lastname, setLastname] = useState('')
  const [idDirector, setIdDirector] = useState<number>(10)
  const [phone1, setPhone1] = useState('')
  const [phone2, setPhone2] = useState('')
  const [city, setCity] = useState('Dhaid')
  const [address, setAddress] = useState('-')
  const [trn, setTrn] = useState('')
  const [locLatitude, setLocLatitude] = useState('')
  const [locLongitude, setLocLongitude] = useState('')
  const [mark, setMark] = useState<string | null>('2')
  const [sale, setSale] = useState(true)
  const [work, setWork] = useState(true)
  const [parts, setParts] = useState(true)
  const [bulk, setBulk] = useState(true)

  // -- Default map location (client-only) --
  const [defaultMapLat, setDefaultMapLat] = useState('')
  const [defaultMapLng, setDefaultMapLng] = useState('')

  // -- UI state --
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [contactSheetOpen, setContactSheetOpen] = useState(false)
  const [contactCount, setContactCount] = useState(0)

  // -- Refs for Enter key navigation --
  const firstnameRef = useRef<HTMLInputElement>(null)
  const lastnameRef = useRef<HTMLInputElement>(null)
  const addressRef = useRef<HTMLInputElement>(null)
  const cityRef = useRef<HTMLInputElement>(null)
  const phone1Ref = useRef<HTMLInputElement>(null)
  const phone2Ref = useRef<HTMLInputElement>(null)
  const trnRef = useRef<HTMLInputElement>(null)
  const latitudeRef = useRef<HTMLInputElement>(null)
  const longitudeRef = useRef<HTMLInputElement>(null)
  const markRef = useRef<HTMLButtonElement>(null)
  const directorRef = useRef<HTMLSelectElement>(null)
  const saveRef = useRef<HTMLButtonElement>(null)

  // -- Lookups --
  const [citySuggestions, setCitySuggestions] = useState<string[]>([])
  const [directors, setDirectors] = useState<ComResourceDTO[]>([])

  // -- Load lookups on open --
  useEffect(() => {
    if (!isOpen) return

    // Reset form or populate from supplier
    if (supplier) {
      setFirstname(supplier.firstName)
      setLastname(supplier.lastName || '')
      setIdDirector(supplier.idDirector || 10)
      setPhone1(supplier.phone1 || '')
      setPhone2(supplier.phone2 || '')
      setCity(supplier.city || '')
      setAddress(supplier.address || '')
      setTrn(supplier.trn || '')
      setLocLatitude(supplier.locLatitude || '')
      setLocLongitude(supplier.locLongitude || '')
      setMark(supplier.mark || null)
      setSale(supplier.sale === 1)
      setWork(supplier.work === 1)
      setParts(supplier.parts === 1)
      setBulk(supplier.bulk === 1)
    } else {
      setFirstname(toProperCase(initialFirstName))
      setLastname('')
      setIdDirector(10)
      setPhone1('')
      setPhone2('')
      setCity('Dhaid')
      setAddress('-')
      setTrn('')
      setLocLatitude('')
      setLocLongitude('')
      setMark('2')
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

    // Load distinct cities
    const load = async () => {
      try {
        const cities = await getDistinctCities()
        setCitySuggestions(cities)
      } catch (err) {
        console.error('Failed to load city suggestions:', err)
      }
    }
    load()

    // Load directors from ComResources where Director = 1
    const loadDirectors = async () => {
      try {
        const resources = await getComResources()
        setDirectors(resources.filter(r => r.Director === 1))
      } catch (err) {
        console.error('Failed to load directors:', err)
      }
    }
    loadDirectors()

    // Load contact count in edit mode
    if (supplier) {
      getSupplierContacts(supplier.idSupplier)
        .then((contacts: ComSupplierContactDTO[]) => setContactCount(contacts.length))
        .catch(() => setContactCount(0))
    } else {
      setContactCount(0)
    }
  }, [isOpen, initialFirstName, supplier])

  // -- Save --
  const handleSave = async () => {
    if (!firstname.trim()) {
      setError('First name is required')
      return
    }

    try {
      setSaving(true)
      setError(null)

      const supplierData = {
        sale,
        work,
        parts,
        bulk,
        mark: mark || undefined,
        firstName: firstname.trim(),
        lastName: lastname || undefined,
        address: address || undefined,
        phone1: phone1 || undefined,
        phone2: phone2 || undefined,
        city: city || undefined,
        trn: trn || undefined,
        locLatitude: locLatitude || undefined,
        locLongitude: locLongitude || undefined,
        idDirector,
        // Com_Supplier.UpdateID is NOT NULL (no DB default) — must send a value
        updateId: '',
      }

      if (isEditMode && supplier) {
        // Update existing supplier
        const updated = await updateComSupplier(supplier.idSupplier, supplierData)
        onUpdated?.(updated.idSupplier)
      } else {
        // Create new supplier
        const created = await createComSupplier(supplierData)
        onCreated?.(created.idSupplier)
      }
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : isEditMode ? 'Failed to update supplier' : 'Failed to create supplier')
    } finally {
      setSaving(false)
    }
  }

  // -- Render --
  return (
    // Sheet for  Edit Supplier
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      {/* Sheet for  Edit Supplier */}
      <SheetContent
        side="right"
        className="sm:max-w-2xl overflow-y-auto pt-0 pb-0 "
        onOpenAutoFocus={(e) => {
          e.preventDefault()
          firstnameRef.current?.focus()
        }}
      >
        <SheetHeader>
          <div className="flex pt-1 items-center justify-between gap-4 pr-8">
            <SheetTitle>
              {isEditMode
                ? `Supplier ID : ${supplier?.idSupplier ?? '(new)'}`
                : 'Create New Supplier'}
            </SheetTitle>
            <div className="flex items-center gap-2">
              {isEditMode && supplier && (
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

        {/* Error banner */}
        {error && (
          <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
            {error}
          </div>
        )}

        {/* Form card */}
        {/* Card for  Form */}
        <Card className="mt-4 pb-0 bg-white shadow-sm border border-gray-200">
          <CardContent className="pt-1 pb-2 ">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-2 gap-2">
              {/* Row 1: First Name, Last Name */}
              <div className="space-y-1">
                {/* AibLabel for  First Name */}
                <AibLabel htmlFor="ss.firstname">First Name *</AibLabel>
                {/* Input for  First Name */}
                <Input
                  id="ss.firstname"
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
                <AibLabel htmlFor="ss.lastname">Last Name</AibLabel>
                {/* Input for  Last Name */}
                <Input
                  id="ss.lastname"
                  ref={lastnameRef}
                  tabIndex={2}
                  value={lastname}
                  onChange={(e) => setLastname(toProperCase(e.target.value))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addressRef.current?.focus()
                    }
                  }}
                  disabled={saving}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-2 gap-2">
              {/* Row 2: Address, City */}
              <div className="space-y-1">
                {/* AibLabel for  Address */}
                <AibLabel htmlFor="ss.address">Address</AibLabel>
                {/* Input for  Address */}
                <Input
                  id="ss.address"
                  ref={addressRef}
                  tabIndex={3}
                  value={address}
                  onChange={(e) => setAddress(toProperCase(e.target.value))}
                  onFocus={(e) => { if (!isNativePlatform()) e.target.select() }}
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
                <AibLabel htmlFor="ss.city">City</AibLabel>
                {/* Input for  City */}
                <Input
                  id="ss.city"
                  ref={cityRef}
                  list="ss-cities"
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
                <datalist id="ss-cities">
                  {sortByRelevance(citySuggestions, city).map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-2">
              {/* Row 3: Phone 1, Phone 2, TRN */}
              <div className="space-y-1">
                {/* AibLabel for  Phone 1 */}
                <AibLabel htmlFor="ss.phone1">Phone 1</AibLabel>
                {/* Input for  Phone 1 */}
                <Input
                  id="ss.phone1"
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
                <AibLabel htmlFor="ss.phone2">Phone 2</AibLabel>
                {/* Input for  Phone 2 */}
                <Input
                  id="ss.phone2"
                  ref={phone2Ref}
                  tabIndex={6}
                  value={phone2}
                  onChange={(e) => setPhone2(formatPhone(e.target.value))}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); trnRef.current?.focus() } }}
                  disabled={saving}
                />
              </div>

              <div className="space-y-1">
                {/* AibLabel for  TRN */}
                <AibLabel htmlFor="ss.trn">TRN</AibLabel>
                {/* Input for  TRN */}
                <Input
                  id="ss.trn"
                  ref={trnRef}
                  tabIndex={7}
                  value={trn}
                  onChange={(e) => setTrn(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); latitudeRef.current?.focus() } }}
                  disabled={saving}
                />
              </div>

              {/* Row 4: Latitude, Longitude */}
              <div className="space-y-1">
                {/* AibLabel for  Latitude */}
                <AibLabel htmlFor="ss.latitude">Latitude</AibLabel>
                {/* Input for  Latitude */}
                <Input
                  id="ss.latitude"
                  ref={latitudeRef}
                  tabIndex={8}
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
                <AibLabel htmlFor="ss.longitude">Longitude</AibLabel>
                {/* Input for  Longitude */}
                <Input
                  id="ss.longitude"
                  ref={longitudeRef}
                  tabIndex={9}
                  type="number"
                  step="any"
                  value={locLongitude}
                  onChange={(e) => setLocLongitude(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); directorRef.current?.focus() } }}
                  disabled={saving}
                />
              </div>

              {/* Row 5: Director */}
              <div className="space-y-1">
                {/* AibLabel for  Director */}
                <AibLabel htmlFor="ss.director">Director</AibLabel>
                {/* Select for  Director */}
                <select
                  id="ss.director"
                  ref={directorRef}
                  tabIndex={10}
                  className="w-full h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm disabled:cursor-not-allowed disabled:opacity-50"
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

              {/* Row 6: Sale, Work, Parts, Bulk, Mark */}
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
                    <SelectTrigger id="ss.mark" ref={markRef} tabIndex={11} className="w-[180px]" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); saveRef.current?.focus() } }}>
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

      {/* Contact Persons Sheet (edit mode only) */}
      {supplier && (
        <SupplierContactSheet
          isOpen={contactSheetOpen}
          onClose={() => setContactSheetOpen(false)}
          idSupplier={supplier.idSupplier}
          onContactsChanged={(count) => setContactCount(count)}
        />
      )}
    </Sheet>
  )
}
