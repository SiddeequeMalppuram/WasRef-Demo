//#region web/src/features/Work/WorkOrder/Tab/TabWorkOrderCustomerSheet.tsx
/**
 * TabWorkOrderCustomerSheet — Bottom sheet customer picker for a work order on mobile.
 * Opened by double-tapping the Customer label on TabWorkOrderCard.
 * Uses AibComboCustomer (search + create) and saves immediately on selection
 * (parent handleInlineSave → updateWorkWork), mirroring the edit sheet:
 * the chosen customer's director is applied together with idCustomer.
 *
 * Hierarchy:
 *   Sheet (bottom, max 85vh, scrollable, slate tint)
 *     ├─ Header    → "Customer — Work #<id>"
 *     ├─ Picker    → AibComboCustomer (search, create new)
 *     ├─ Actions   → Edit customer | Add New Customer | Cancel
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useMemo } from 'react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { AibComboCustomer } from '@/core/AibComponents/AibCombobox'
import type { AibComboCustomerOption } from '@/core/AibComponents/AibCombobox'
import type { WorkCustomerDTO } from '../../Work.types'

// -------------------------------------------------------------------------------
// -- Props ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface TabWorkOrderCustomerSheetProps {
  isOpen: boolean
  onClose: () => void
  workOrderId: number | null
  customers: WorkCustomerDTO[]
  currentCustomerId: number
  currentCustomerName?: string
  onSelectCustomer: (idCustomer: number, idDirector?: number | null) => void
  onCreateCustomer?: (searchTerm: string) => void
  onEditCustomer?: (customerId: number) => void
}

// -------------------------------------------------------------------------------
// -- TabWorkOrderCustomerSheet ---------------------------------------------------
// -------------------------------------------------------------------------------

export function TabWorkOrderCustomerSheet({
  isOpen,
  onClose,
  workOrderId,
  customers,
  currentCustomerId,
  currentCustomerName,
  onSelectCustomer,
  onCreateCustomer,
  onEditCustomer,
}: TabWorkOrderCustomerSheetProps) {
  // -----------------------------------------------------------------------------
  // -- Options: lookup customers + current-customer fallback ----------------------
  // -----------------------------------------------------------------------------

  const options = useMemo(() => {
    const base: AibComboCustomerOption[] = customers.map((customer) => ({
      value: customer.idCustomer,
      label: `${customer.customerName} - ${customer.idCustomer}`,
      data: { ...customer } as AibComboCustomerOption['data'],
    }))
    if (currentCustomerId && !base.some((opt) => opt.value === currentCustomerId)) {
      const name = currentCustomerName || `Customer #${currentCustomerId}`
      base.push({
        value: currentCustomerId,
        label: name,
        data: {
          idCustomer: currentCustomerId,
          customerName: name,
          phone1: null,
          phone2: null,
          city: null,
          address: null,
          idDirector: null,
        } as AibComboCustomerOption['data'],
      })
    }
    return base
  }, [customers, currentCustomerId, currentCustomerName])

  // -----------------------------------------------------------------------------
  // -- Handler: select customer (applies the customer's director) ----------------
  // -----------------------------------------------------------------------------

  const handleSelect = (idCustomer: number) => {
    const selected = options.find((opt) => opt.value === idCustomer)
    onSelectCustomer(idCustomer, selected?.data?.idDirector ?? null)
    onClose()
  }

  return (
    /* Sheet for  Change Customer (mobile) */
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      <SheetContent side="bottom" className="rounded-t-lg max-h-[85vh] overflow-y-auto px-4 pb-6 pt-2 bg-slate-50">
        {/* ======================================================================== */}
        {/* Header — picker title                                                   */}
        {/* ======================================================================== */}
        {/* Card for  Sheet header */}
        <SheetHeader className="w-full">
          {/* Sheet for  Change Customer (title) */}
          <SheetTitle className="w-full text-center text-base">
            Customer {workOrderId ? `— Work #${workOrderId}` : ''}
          </SheetTitle>
        </SheetHeader>

        {/* ======================================================================== */}
        {/* Picker — AibComboCustomer (search + create)                             */}
        {/* ======================================================================== */}
        {/* Card for  Customer picker (search + create) */}
        <div className="mt-3">
          {/* Label for  Customer */}
          <label className="block text-[13px] font-medium text-gray-500 mb-0.5">Search customer</label>
          {/* AibCombobox for  Customer */}
          <AibComboCustomer
            value={currentCustomerId}
            onChange={handleSelect}
            options={options}
            placeholder="Search customer..."
            className="w-full"
            onCreateCustomer={onCreateCustomer}
            openOnFocus={true}
            openOnClick={true}
          />
        </div>

        {/* ======================================================================== */}
        {/* Actions — edit | add new | cancel                                       */}
        {/* ======================================================================== */}
        {/* Button for  Edit Customer */}
        {currentCustomerId ? (
          <button
            onClick={() => {
              onClose()
              onEditCustomer?.(currentCustomerId)
            }}
            className="mt-3 h-12 w-full rounded-md border border-indigo-200 bg-white text-base font-medium text-indigo-600 transition-colors active:bg-indigo-50"
          >
            Edit customer #{currentCustomerId}
          </button>
        ) : null}

        {/* Button for  Add New Customer */}
        {onCreateCustomer ? (
          <button
            onClick={() => {
              onClose()
              onCreateCustomer('')
            }}
            className="mt-2 h-12 w-full rounded-md border border-emerald-200 bg-white text-base font-medium text-emerald-600 transition-colors active:bg-emerald-50"
          >
            Add New Customer
          </button>
        ) : null}

        {/* Button for  Cancel */}
        <button
          onClick={onClose}
          className="mt-2 h-12 w-full rounded-md border border-slate-300 bg-white text-base text-slate-700 transition-colors active:bg-slate-100"
        >
          Cancel
        </button>
      </SheetContent>
    </Sheet>
  )
}
