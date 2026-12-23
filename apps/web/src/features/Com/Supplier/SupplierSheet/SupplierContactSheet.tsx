//#region web/src/features/Com/Supplier/SupplierSheet/SupplierContactSheet.tsx
/**
 * SupplierContactSheet — Side panel for managing contact persons of a supplier.
 * - Opens from SupplierSheet in edit mode (requires an existing supplier id).
 * - Loads contacts on open, supports add / edit / delete via the contacts API.
 */
//#endregion

import { useEffect, useState, useRef } from 'react'
import { Plus, Edit2, Trash2 } from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { AibLabel } from '@/core/AibComponents/Aiblabel'
import { formatPhone } from '@/lib/format'
import type { ComSupplierContactDTO } from '../Supplier.types'
import {
  getSupplierContacts,
  createSupplierContact,
  updateSupplierContact,
  deleteSupplierContact,
} from '../Supplier.api'

// ── Types ─────────────────────────────────────────────────────────────────────

interface SupplierContactSheetProps {
  isOpen: boolean
  onClose: () => void
  idSupplier: number
  onContactsChanged?: (count: number) => void
}

// ── Constants ─────────────────────────────────────────────────────────────────

/** Convert first letter of each word to uppercase */
const toProperCase = (val: string) =>
  val.replace(/\b\w/g, (c) => c.toUpperCase())

// ── Component ─────────────────────────────────────────────────────────────────

export function SupplierContactSheet({
  isOpen,
  onClose,
  idSupplier,
  onContactsChanged,
}: SupplierContactSheetProps) {
  // Contacts state for the selected supplier
  const [contacts, setContacts] = useState<ComSupplierContactDTO[]>([])
  const [editingContactId, setEditingContactId] = useState<number | null>(null)
  const [isAddingContact, setIsAddingContact] = useState(false)
  const [newContact, setNewContact] = useState<Partial<ComSupplierContactDTO>>({
    contactName: '',
    phoneNumber: '',
    position: '',
  })

  // UI state
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // ── Refs for Enter key navigation ──
  const contactNameRef = useRef<HTMLInputElement>(null)
  const phoneNumberRef = useRef<HTMLInputElement>(null)
  const positionRef = useRef<HTMLInputElement>(null)
  const submitRef = useRef<HTMLButtonElement>(null)

  // Load contacts on open
  useEffect(() => {
    if (!isOpen || !idSupplier) return
    setError(null)
    setEditingContactId(null)
    setIsAddingContact(false)
    setNewContact({ contactName: '', phoneNumber: '', position: '' })
    getSupplierContacts(idSupplier)
      .then(setContacts)
      .catch(err => setError(`Failed to load contacts: ${err.message}`))
  }, [isOpen, idSupplier])

  // ── Render ──
  return (
    // Sheet for  Contact Persons
        <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      {/* Sheet for  Contact Persons */}
      <SheetContent side="right" className="sm:max-w-2xl overflow-y-auto">
        <SheetHeader>
          <div className="flex items-center justify-between gap-4 pr-8">
            <SheetTitle>Contact Persons ({contacts.length})</SheetTitle>
            <button
              onClick={() => {
                setEditingContactId(null)
                setNewContact({ contactName: '', phoneNumber: '', position: '' })
                setIsAddingContact(true)
              }}
              className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 flex items-center gap-1"
              disabled={saving}
            >
              {/* Icon for Add */}
              <Plus className="h-4 w-4" />
              Add Contact
            </button>
          </div>
        </SheetHeader>

        {/* Error banner */}
        {error && (
          <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
            {error}
          </div>
        )}

        {/* Add/Edit Contact Form */}
        {(editingContactId !== null || isAddingContact) && (
          <div className="mt-4 p-4 bg-gray-50 rounded border">
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                {/* AibLabel for  Contact Name */}
                <AibLabel htmlFor="contactName">Contact Name *</AibLabel>
                {/* Input for  Contact Name */}
                <Input
                  id="contactName"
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
                <AibLabel htmlFor="phoneNumber">Phone Number</AibLabel>
                {/* Input for  Phone Number */}
                <Input
                  id="phoneNumber"
                  ref={phoneNumberRef}
                  value={newContact.phoneNumber || ''}
                  onChange={(e) => setNewContact({ ...newContact, phoneNumber: formatPhone(e.target.value) })}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); positionRef.current?.focus() } }}
                  disabled={saving}
                />
              </div>
              <div className="space-y-1">
                {/* AibLabel for  Position */}
                <AibLabel htmlFor="position">Position</AibLabel>
                {/* Input for  Position */}
                <Input
                  id="position"
                  ref={positionRef}
                  value={newContact.position || ''}
                  onChange={(e) => setNewContact({ ...newContact, position: toProperCase(e.target.value) })}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submitRef.current?.focus() } }}
                  disabled={saving}
                />
              </div>
            </div>
            <div className="flex gap-2 mt-2">
              <button
                ref={submitRef}
                onClick={async () => {
                  try {
                    setSaving(true)
                    setError(null)
                    if (editingContactId !== null) {
                      // Update existing contact
                      await updateSupplierContact(idSupplier, editingContactId, {
                        contactName: newContact.contactName!,
                        phoneNumber: newContact.phoneNumber || undefined,
                        position: newContact.position || undefined,
                      })
                      setContacts(contacts.map(c =>
                        c.idContact === editingContactId
                          ? { ...c, ...newContact, idSupplier }
                          : c
                      ))
                    } else {
                      // Create new contact
                      const created = await createSupplierContact(idSupplier, {
                        idSupplier,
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
                className="px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600"
                disabled={saving || !newContact.contactName}
              >
                {editingContactId !== null ? 'Update' : 'Add'}
              </button>
              <button
                onClick={() => {
                  setNewContact({ contactName: '', phoneNumber: '', position: '' })
                  setEditingContactId(null)
                  setIsAddingContact(false)
                }}
                className="px-3 py-1 bg-gray-500 text-white rounded hover:bg-gray-600"
                disabled={saving}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Contacts List */}
        {/* Card for  Contacts */}
        <Card className="mt-4 bg-white shadow-sm border border-gray-200">
          <CardContent className="pt-4">
            {contacts.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No contacts added yet. Click "Add Contact" to add one.
              </div>
            ) : (
              <div className="space-y-2">
                {contacts.map((contact) => (
                  <div
                    key={contact.idContact}
                    className="flex items-center justify-between p-3 bg-white border rounded hover:bg-gray-50"
                  >
                    <div className="flex-1">
                      <div className="font-medium">{contact.contactName}</div>
                      <div className="text-sm text-muted-foreground">
                        {contact.phoneNumber && <span>📞 {contact.phoneNumber}</span>}
                        {contact.phoneNumber && contact.position && <span className="mx-2">•</span>}
                        {contact.position && <span>💼 {contact.position}</span>}
                      </div>
                    </div>
                    <div className="flex gap-1">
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
                        className="p-1 text-blue-500 hover:bg-blue-50 rounded"
                        disabled={saving}
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={async () => {
                          if (window.confirm(`Are you sure you want to delete "${contact.contactName}"?`)) {
                            try {
                              setSaving(true)
                              await deleteSupplierContact(idSupplier, contact.idContact)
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
                        className="p-1 text-red-500 hover:bg-red-50 rounded"
                        disabled={saving}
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
      </SheetContent>
    </Sheet>
  )
}
