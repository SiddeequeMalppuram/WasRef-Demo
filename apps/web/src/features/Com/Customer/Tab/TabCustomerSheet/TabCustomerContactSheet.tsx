//#region web/src/features/Com/Customer/Tab/TabCustomerSheet/TabCustomerContactSheet.tsx
/**
 * TabCustomerContactSheet — Bottom-sheet contact persons manager for mobile.
 * Mobile counterpart of Lap/LapCustomerSheet/LapCustomerContactSheet.
 * - Opens from the mobile CustomerSheet in edit mode (requires an existing customer id).
 * - Loads contacts on open, supports add / edit / delete via the contacts API.
 *
 * Hierarchy:
 *   Sheet root (bottom, full-screen)
 *     ├─ Header        → title + count + Add Contact button
 *     ├─ Error banner  → load / save / delete message
 *     ├─ Add/Edit form → Contact Name | Phone Number | Position + Add/Update + Cancel
 *     └─ Contacts card → contact rows (phones / position) + Edit / Delete buttons
 *
 * Enter chain:
 *   Contact Name → Phone Number → Position → Add/Update (= form resets and closes after save)
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useEffect, useState, useRef } from 'react'
import { Plus, Edit2, Trash2, X } from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { AibLabel } from '@/core/AibComponents/Aiblabel'
import { formatPhone } from '@/lib/format'
import type { ComCustomerContactDTO } from '../../Customer.types'
import {
  getCustomerContacts,
  createCustomerContact,
  updateCustomerContact,
  deleteCustomerContact,
} from '../../Customer.api'

// -------------------------------------------------------------------------------
// -- Props ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface TabCustomerContactSheetProps {
  isOpen: boolean
  onClose: () => void
  idCustomer: number
  onContactsChanged?: (count: number) => void
}

// -------------------------------------------------------------------------------
// -- Helpers: proper case -------------------------------------------------------
// -------------------------------------------------------------------------------

/** Convert first letter of each word to uppercase */
const toProperCase = (val: string) =>
  val.replace(/\b\w/g, (c) => c.toUpperCase())

// -------------------------------------------------------------------------------
// -- TabCustomerContactSheet -----------------------------------------------------
// -------------------------------------------------------------------------------

export function TabCustomerContactSheet({
  isOpen,
  onClose,
  idCustomer,
  onContactsChanged,
}: TabCustomerContactSheetProps) {
  // -----------------------------------------------------------------------------
  // -- State: contacts, editing mode and form ------------------------------------
  // -----------------------------------------------------------------------------

  // Contacts state for the selected customer
  const [contacts, setContacts] = useState<ComCustomerContactDTO[]>([])
  const [editingContactId, setEditingContactId] = useState<number | null>(null)
  const [isAddingContact, setIsAddingContact] = useState(false)
  const [newContact, setNewContact] = useState<Partial<ComCustomerContactDTO>>({
    contactName: '',
    phoneNumber: '',
    position: '',
  })

  // -----------------------------------------------------------------------------
  // -- UI state ------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // -----------------------------------------------------------------------------
  // -- Focus helpers for Enter chain: Contact Name → Phone Number → Position →
  //    Add/Update ----------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const contactNameRef = useRef<HTMLInputElement>(null)
  const phoneNumberRef = useRef<HTMLInputElement>(null)
  const positionRef = useRef<HTMLInputElement>(null)
  const submitRef = useRef<HTMLButtonElement>(null)

  // -----------------------------------------------------------------------------
  // -- Effects: load contacts on open --------------------------------------------
  // -----------------------------------------------------------------------------

  useEffect(() => {
    if (!isOpen || !idCustomer) return
    setError(null)
    setEditingContactId(null)
    setIsAddingContact(false)
    setNewContact({ contactName: '', phoneNumber: '', position: '' })
    getCustomerContacts(idCustomer)
      .then(setContacts)
      .catch(err => setError(`Failed to load contacts: ${err.message}`))
  }, [isOpen, idCustomer])

  // -----------------------------------------------------------------------------
  // -- Render --------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  // Sheet for  Contact Persons
  return (
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      {/* Sheet for  Contact Persons */}
      <SheetContent
        side="bottom"
        className="top-0 flex h-[100dvh] max-h-none w-full flex-col gap-0 rounded-none border-0 p-0"
      >
        {/* ====================================================================== */}
        {/* Header — title + count + Add Contact                                 */}
        {/* ====================================================================== */}

        <SheetHeader className="sticky top-0 z-10 border-b bg-background px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <SheetTitle className="min-w-0 truncate text-left text-base">Contact Persons ({contacts.length})</SheetTitle>
            <div className="flex shrink-0 items-center gap-1">
              {/* Button for Add Contact */}
              <button
                onClick={() => {
                  setEditingContactId(null)
                  setNewContact({ contactName: '', phoneNumber: '', position: '' })
                  setIsAddingContact(true)
                }}
                className="flex min-h-10 items-center gap-1 rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white active:bg-blue-700 disabled:opacity-50"
                disabled={saving}
              >
                {/* Icon for Add */}
                <Plus className="h-4 w-4" />
                Add
              </button>
              {/* Button for Close */}
              <button
                onClick={onClose}
                className="flex min-h-10 min-w-10 items-center justify-center rounded-md border bg-white text-gray-600 active:bg-gray-100"
                aria-label="Close contact persons"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </SheetHeader>

        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          {/* ==================================================================== */}
          {/* Error banner — load / save / delete message                          */}
          {/* ==================================================================== */}

          {/* Error banner */}
          {error && (
            <div className="rounded border border-red-200 bg-red-50 p-2 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* ==================================================================== */}
          {/* Add/Edit form — contact fields and actions                           */}
          {/* ==================================================================== */}

          {/* Add/Edit Contact Form */}
          {(editingContactId !== null || isAddingContact) && (
            <div className="rounded-lg border bg-gray-50 p-3">
              <div className="grid grid-cols-1 gap-3">
                <div className="space-y-1">
                  {/* AibLabel for  Contact Name */}
                  <AibLabel htmlFor="tab.contactName">Contact Name *</AibLabel>
                  {/* Input for  Contact Name */}
                  <Input
                    id="tab.contactName"
                    ref={contactNameRef}
                    value={newContact.contactName || ''}
                    onChange={(e) => setNewContact({ ...newContact, contactName: e.target.value })}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); phoneNumberRef.current?.focus() } }}
                    disabled={saving}
                    autoFocus
                  />
                </div>
                <div className="space-y-1">
                  {/* AibLabel for  Phone Number */}
                  <AibLabel htmlFor="tab.contactPhone">Phone Number</AibLabel>
                  {/* Input for  Phone Number */}
                  <Input
                    id="tab.contactPhone"
                    ref={phoneNumberRef}
                    type="tel"
                    inputMode="tel"
                    value={newContact.phoneNumber || ''}
                    onChange={(e) => setNewContact({ ...newContact, phoneNumber: formatPhone(e.target.value) })}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); positionRef.current?.focus() } }}
                    disabled={saving}
                  />
                </div>
                <div className="space-y-1">
                  {/* AibLabel for  Position */}
                  <AibLabel htmlFor="tab.contactPosition">Position</AibLabel>
                  {/* Input for  Position */}
                  <Input
                    id="tab.contactPosition"
                    ref={positionRef}
                    value={newContact.position || ''}
                    onChange={(e) => setNewContact({ ...newContact, position: toProperCase(e.target.value) })}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submitRef.current?.focus() } }}
                    disabled={saving}
                  />
                </div>
              </div>
              <div className="mt-3 flex gap-2">
                {/* Button for Add/Update Contact */}
                <button
                  ref={submitRef}
                  onClick={async () => {
                    try {
                      setSaving(true)
                      setError(null)
                      if (editingContactId !== null) {
                        // Update existing contact
                        await updateCustomerContact(idCustomer, editingContactId, {
                          contactName: newContact.contactName!,
                          phoneNumber: newContact.phoneNumber || undefined,
                          position: newContact.position || undefined,
                        })
                        setContacts(contacts.map(c =>
                          c.idContact === editingContactId
                            ? { ...c, ...newContact, idCustomer }
                            : c
                        ))
                      } else {
                        // Create new contact
                        const created = await createCustomerContact(idCustomer, {
                          idCustomer,
                          contactName: newContact.contactName!,
                          phoneNumber: newContact.phoneNumber || undefined,
                          position: newContact.position || undefined,
                        })
                        setContacts([...contacts, created])
                      }
                      setNewContact({ contactName: '', phoneNumber: '', position: '' })
                      setEditingContactId(null)
                      setIsAddingContact(false)
                      onContactsChanged?.(contacts.length + (editingContactId !== null ? 0 : 1))
                    } catch (err) {
                      setError(`Failed to save contact: ${err instanceof Error ? err.message : 'Unknown error'}`)
                    } finally {
                      setSaving(false)
                    }
                  }}
                  className="min-h-10 flex-1 rounded-md bg-green-600 px-3 py-2 text-sm font-medium text-white active:bg-green-700 disabled:opacity-50"
                  disabled={saving || !newContact.contactName}
                >
                  {editingContactId !== null ? 'Update' : 'Add'}
                </button>
                {/* Button for Cancel */}
                <button
                  onClick={() => {
                    setNewContact({ contactName: '', phoneNumber: '', position: '' })
                    setEditingContactId(null)
                    setIsAddingContact(false)
                  }}
                  className="min-h-10 flex-1 rounded-md bg-gray-500 px-3 py-2 text-sm font-medium text-white active:bg-gray-600 disabled:opacity-50"
                  disabled={saving}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* ==================================================================== */}
          {/* Contacts card — contact rows with Edit / Delete                      */}
          {/* ==================================================================== */}

          {/* Contacts List */}
          {/* Card for  Contacts */}
          <Card className="border-gray-200 bg-white shadow-sm">
            <CardContent className="p-2">
              {contacts.length === 0 ? (
                <div className="py-8 text-center text-muted-foreground">
                  No contacts added yet. Click "Add Contact" to add one.
                </div>
              ) : (
                <div className="space-y-2">
                  {contacts.map((contact) => (
                    <div
                      key={contact.idContact}
                      className="flex items-center justify-between rounded-lg border bg-white p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium">{contact.contactName}</div>
                        <div className="truncate text-sm text-muted-foreground">
                          {contact.phoneNumber && <span>{contact.phoneNumber}</span>}
                          {contact.phoneNumber && contact.position && <span className="mx-2">•</span>}
                          {contact.position && <span>{contact.position}</span>}
                        </div>
                      </div>
                      <div className="flex gap-1">
                        {/* Button for Edit Contact */}
                        <button
                          onClick={() => {
                            setEditingContactId(contact.idContact)
                            setNewContact({
                              contactName: contact.contactName,
                              phoneNumber: contact.phoneNumber,
                              position: contact.position,
                            })
                            setIsAddingContact(false)
                          }}
                          className="min-h-10 min-w-10 rounded-md p-2 text-blue-500 active:bg-blue-50"
                          disabled={saving}
                          aria-label={`Edit ${contact.contactName}`}
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        {/* Button for Delete Contact */}
                        <button
                          onClick={async () => {
                            if (window.confirm(`Are you sure you want to delete "${contact.contactName}"?`)) {
                              try {
                                setSaving(true)
                                await deleteCustomerContact(idCustomer, contact.idContact)
                                const remaining = contacts.filter(c => c.idContact !== contact.idContact)
                                setContacts(remaining)
                                onContactsChanged?.(remaining.length)
                              } catch (err) {
                                setError(`Failed to delete contact: ${err instanceof Error ? err.message : 'Unknown error'}`)
                              } finally {
                                setSaving(false)
                              }
                            }
                          }}
                          className="min-h-10 min-w-10 rounded-md p-2 text-red-500 active:bg-red-50"
                          disabled={saving}
                          aria-label={`Delete ${contact.contactName}`}
                        >
                          {/* Icon for Delete */}
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </SheetContent>
    </Sheet>
  )
}
