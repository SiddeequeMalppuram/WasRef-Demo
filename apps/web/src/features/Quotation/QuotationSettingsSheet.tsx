//#region apps/web/src/features/Quotation/QuotationSettingsSheet.tsx
/**
 * Company letterhead + default VAT + footer note, and status lookup management.
 */
//#endregion

import { useEffect, useState } from 'react'
import { Loader2, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from '@/components/ui/sheet'
import { AibLabel } from '@/core/AibComponents/Aiblabel'
import { AibCardError } from '@/core/AibComponents/AibCard'
import {
  getQuotationSettings,
  updateQuotationSettings,
  getQuotationStatuses,
  createQuotationStatus,
  deleteQuotationStatus,
} from './Quotation.api'
import type { QuotationSettingsDTO, QuotationStatusDTO } from './Quotation.types'

interface QuotationSettingsSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved: (message: string) => void
}

export function QuotationSettingsSheet({ open, onOpenChange, onSaved }: QuotationSettingsSheetProps) {
  const [settings, setSettings] = useState<QuotationSettingsDTO | null>(null)
  const [statuses, setStatuses] = useState<QuotationStatusDTO[]>([])
  const [newStatus, setNewStatus] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [statusBusy, setStatusBusy] = useState(false)

  async function reload() {
    setError(null)
    try {
      const [settingsData, statusData] = await Promise.all([
        getQuotationSettings(),
        getQuotationStatuses(),
      ])
      setSettings(settingsData)
      setStatuses(statusData)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load settings.')
    }
  }

  useEffect(() => {
    if (open) reload()
  }, [open])

  function patchSettings(patch: Partial<QuotationSettingsDTO>) {
    setSettings((prev) => (prev ? { ...prev, ...patch } : prev))
  }

  async function handleSave() {
    if (!settings) return
    setSaving(true)
    setError(null)
    try {
      const updated = await updateQuotationSettings({
        companyName: settings.companyName,
        phone: settings.phone,
        address: settings.address,
        email: settings.email,
        trn: settings.trn,
        website: settings.website,
        defaultVat: Number(settings.defaultVat) || 0,
        footerNote: settings.footerNote,
      })
      setSettings(updated)
      onSaved('Quotation settings saved!')
      onOpenChange(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save settings.')
    } finally {
      setSaving(false)
    }
  }

  async function handleAddStatus() {
    const label = newStatus.trim()
    if (!label) return
    setStatusBusy(true)
    setError(null)
    try {
      await createQuotationStatus({ label, sortOrder: statuses.length + 1 })
      setNewStatus('')
      setStatuses(await getQuotationStatuses())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to add status.')
    } finally {
      setStatusBusy(false)
    }
  }

  async function handleDeleteStatus(id: number) {
    setStatusBusy(true)
    setError(null)
    try {
      await deleteQuotationStatus(id)
      setStatuses(await getQuotationStatuses())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to delete status.')
    } finally {
      setStatusBusy(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {/* Sheet for Quotation Settings */}
      <SheetContent side="right" className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader>
          {/* Sheet Title for Quotation Settings */}
          <SheetTitle>Quotation Settings</SheetTitle>
        </SheetHeader>

        <div className="mt-4 space-y-4">
          {error && (
            /* AibCard for Error */
            <AibCardError error={error} />
          )}

          {settings && (
            <>
              <div>
                {/* AibLabel for Company Name */}
                <AibLabel>Company Name</AibLabel>
                {/* Input for Company Name */}
                <Input
                  value={settings.companyName}
                  onChange={(e) => patchSettings({ companyName: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  {/* AibLabel for Phone */}
                  <AibLabel>Phone</AibLabel>
                  {/* Input for Phone */}
                  <Input
                    value={settings.phone ?? ''}
                    onChange={(e) => patchSettings({ phone: e.target.value })}
                  />
                </div>
                <div>
                  {/* AibLabel for Email */}
                  <AibLabel>Email</AibLabel>
                  {/* Input for Email */}
                  <Input
                    value={settings.email ?? ''}
                    onChange={(e) => patchSettings({ email: e.target.value })}
                  />
                </div>
              </div>

              <div>
                {/* AibLabel for Address */}
                <AibLabel>Address</AibLabel>
                {/* Textarea for Address */}
                <Textarea
                  rows={2}
                  value={settings.address ?? ''}
                  onChange={(e) => patchSettings({ address: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  {/* AibLabel for TRN */}
                  <AibLabel>TRN</AibLabel>
                  {/* Input for TRN */}
                  <Input
                    value={settings.trn ?? ''}
                    onChange={(e) => patchSettings({ trn: e.target.value })}
                  />
                </div>
                <div>
                  {/* AibLabel for Website */}
                  <AibLabel>Website</AibLabel>
                  {/* Input for Website */}
                  <Input
                    value={settings.website ?? ''}
                    onChange={(e) => patchSettings({ website: e.target.value })}
                  />
                </div>
                <div>
                  {/* AibLabel for Default VAT */}
                  <AibLabel>Default VAT %</AibLabel>
                  {/* Input for Default VAT */}
                  <Input
                    inputMode="decimal"
                    value={String(settings.defaultVat)}
                    onChange={(e) => patchSettings({ defaultVat: Number(e.target.value) || 0 })}
                  />
                </div>
              </div>

              <div>
                {/* AibLabel for Footer Note */}
                <AibLabel>Footer Note</AibLabel>
                {/* Textarea for Footer Note */}
                <Textarea
                  rows={2}
                  value={settings.footerNote ?? ''}
                  onChange={(e) => patchSettings({ footerNote: e.target.value })}
                />
              </div>
            </>
          )}

          <div className="space-y-2">
            {/* AibLabel for Statuses */}
            <AibLabel>Statuses</AibLabel>
            <div className="space-y-1">
              {statuses.map((status) => (
                <div
                  key={status.idStatus}
                  className="flex items-center justify-between rounded-md border border-white/10 px-2 py-1.5 text-sm"
                >
                  <span>{status.label}</span>
                  {/* Button for Delete Status */}
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7"
                    disabled={statusBusy}
                    onClick={() => handleDeleteStatus(status.idStatus)}
                    aria-label={`Delete ${status.label}`}
                  >
                    <Trash2 size={13} />
                  </Button>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              {/* Input for New Status */}
              <Input
                value={newStatus}
                placeholder="New status label"
                onChange={(e) => setNewStatus(e.target.value)}
              />
              {/* Button for Add Status */}
              <Button type="button" variant="outline" onClick={handleAddStatus} disabled={statusBusy}>
                {statusBusy ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
              </Button>
            </div>
          </div>
        </div>

        <SheetFooter className="mt-4 flex-row justify-end gap-2">
          {/* Button for Cancel */}
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          {/* Button for Save Settings */}
          <Button type="button" onClick={handleSave} disabled={saving || !settings}>
            {saving && <Loader2 size={14} className="mr-1 animate-spin" />} Save
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
