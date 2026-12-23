//#region web/src/features/Com/Customer/Tab/TabCustomerGoogle/TabCustomerGoogle.tsx
/**
 * TabCustomerGoogle — global Google Contacts customer picker.
 *
 * Opened from the TabCustomerDialer header (the Google button, before Reload)
 * and mounted inside the dialer's sheet, so it stacks above the customer list.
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
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useEffect, useRef, useState } from 'react'
import { GoogleContactsPicker } from './TabCustomerGoogleSync'
import { getComCustomer } from '../../Customer.api'
import type { ComCustomerDTO, GoogleContactCandidate } from '../../Customer.types'
import type { LookupData } from '@/features/Work/Work.types'
import { createWorkWork } from '@/features/Work/Work.api'
import { loadLookupData } from '@/features/Work/Work.utils'
import { TabWorkOrderAddSheet } from '@/features/Work/WorkOrder/Tab/TabWorkOrderAddSheet'
import { useCustomerGoogleSync } from '../../hooks/useCustomerGoogleSync'
import { useCustomers } from '../../hooks/useCustomers'
import { TabCustomerSheet } from '../TabCustomerSheet/TabCustomerSheet'
import { digitsOnly } from '../TabCustomerDialer/TabCustomerDialer.utils'
import { useTabCustomerGoogleStore } from './TabCustomerGoogle.store'

// -------------------------------------------------------------------------------
// -- TabCustomerGoogle -----------------------------------------------------------
// -------------------------------------------------------------------------------

export function TabCustomerGoogle() {
  // ---------------------------------------------------------------------------
  // -- Store and customer data ------------------------------------------------
  // ---------------------------------------------------------------------------

  const isOpen = useTabCustomerGoogleStore((state) => state.isOpen)
  const close = useTabCustomerGoogleStore((state) => state.close)
  const { data: customers = [], refetch } = useCustomers(isOpen)
  const [customerSheetOpen, setCustomerSheetOpen] = useState(false)
  const [selectedCustomer, setSelectedCustomer] = useState<ComCustomerDTO | null>(null)
  const [workOrderLookups, setWorkOrderLookups] = useState<LookupData | null>(null)
  const [workOrderCustomerId, setWorkOrderCustomerId] = useState<number | null>(null)
  const [workOrderSheetOpen, setWorkOrderSheetOpen] = useState(false)
  const [workOrderSaving, setWorkOrderSaving] = useState(false)

  // The contact that just became a customer: the picker marks that row instead of closing.
  const [linkedContact, setLinkedContact] = useState<{ resourceName: string; idCustomer: number } | null>(null)

  // Row create button → the customer form, seeded with the contact. The Google
  // link travels separately (`resourceName`) and is written by the push that
  // follows the save, so the contact ends up tagged `#IDCustomer`.
  const [creatingContact, setCreatingContact] = useState<GoogleContactCandidate | null>(null)

  // Bulk "Add All" (Google Only): one customer per contact, each one linked and
  // tagged `#IDCustomer` in Google. Runs sequentially so a failure never leaves a
  // half-created batch; the picker shows progress and can stop it.
  const bulkRunningRef = useRef(false)
  const bulkCancelRef = useRef(false)
  const [addAllProgress, setAddAllProgress] = useState<{ done: number; total: number } | null>(null)

  // Bulk "Delete Selected" — same shape, destructive, so it also runs one by one.
  const deleteCancelRef = useRef(false)
  const [deleteProgress, setDeleteProgress] = useState<{ done: number; total: number } | null>(null)

  // Bulk "Add Selected to Google" — one push per customer (create or update + tag).
  const pushCancelRef = useRef(false)
  const [pushSelectedProgress, setPushSelectedProgress] = useState<{ done: number; total: number } | null>(null)

  // The Contacts list must survive every child sheet: the customer form, the
  // order form and the customer editor all open ON TOP of it. Radix reports the
  // child's dismissal to this sheet too while it unmounts, which used to close
  // the whole picker — so close requests are ignored from the moment a child
  // opens until a moment after the last one closes.
  const childSheetOpenRef = useRef(false)
  useEffect(() => {
    const childOpen = creatingContact !== null || customerSheetOpen || workOrderSheetOpen
    if (childOpen) {
      childSheetOpenRef.current = true
      return
    }
    const timer = window.setTimeout(() => {
      childSheetOpenRef.current = false
    }, 400)
    return () => window.clearTimeout(timer)
  }, [creatingContact, customerSheetOpen, workOrderSheetOpen])

  /** Only a direct dismissal closes the Contacts list, never a child sheet's. */
  const handlePickerClose = () => {
    if (childSheetOpenRef.current) return
    close()
  }

  // ---------------------------------------------------------------------------
  // -- Google sync -------------------------------------------------------------
  // ---------------------------------------------------------------------------

  const google = useCustomerGoogleSync({
    customer: null,
    onCustomerUpdated: () => undefined,
    onCustomerCreated: (result) => {
      void refetch()
      // A bulk run keeps the Contacts list: the picker marks its own rows and no
      // customer sheet may pop up over it.
      if (bulkRunningRef.current) return
      void getComCustomer(result.idCustomer)
        .then((customer) => {
          setSelectedCustomer(customer)
          setCustomerSheetOpen(true)
        })
        .catch(() => undefined)
    },
  })

  // ---------------------------------------------------------------------------
  // -- Handlers ----------------------------------------------------------------
  // ---------------------------------------------------------------------------

  const openCustomer = (idCustomer: number) => {
    void getComCustomer(idCustomer)
      .then((customer) => {
        setSelectedCustomer(customer)
        setCustomerSheetOpen(true)
      })
      .catch(() => undefined)
  }

  /**
   * Row create button → the customer form, seeded with the contact's name and
   * phones (no AI drafting). On save the record is pushed to Google, which links
   * this very contact and writes `#IDCustomer` as its family name, so the number
   * matches on its own from then on; the Add Work Order sheet then opens for the
   * new customer.
   */
  const createFromContact = (candidate: GoogleContactCandidate) => {
    setCreatingContact(candidate)
  }

  const handleContactCustomerCreated = async (
    customer: ComCustomerDTO,
    options?: { order?: boolean },
  ) => {
    const candidate = creatingContact
    setCreatingContact(null)
    await refetch()
    if (!candidate) return

    const outcome = await google.pushCustomer(customer, {
      resourceName: candidate.resourceName,
    })
    if (outcome.status === 'updated') {
      setLinkedContact({
        resourceName: candidate.resourceName,
        idCustomer: customer.idCustomer,
      })
      void refetch()
    }

    // Only "Save & Order" carries the new customer into the order form.
    if (options?.order) void addToWorkOrder(customer.idCustomer)
  }

  /**
   * Bulk "Add All" — the Google Only list becomes customers one at a time, and
   * each contact gets `#IDCustomer` written back (the API's
   * `createCustomerFromGoogleContact` links the contact, tags it and reuses an
   * existing customer when the phone already matches).
   */
  const handleAddAllContacts = async (candidates: GoogleContactCandidate[]) => {
    if (candidates.length === 0) return { added: 0, failed: 0, done: [] }

    bulkRunningRef.current = true
    bulkCancelRef.current = false
    setAddAllProgress({ done: 0, total: candidates.length })

    const done: { resourceName: string; idCustomer: number }[] = []
    let failed = 0

    for (let index = 0; index < candidates.length; index += 1) {
      if (bulkCancelRef.current) break
      const candidate = candidates[index]
      try {
        const result = await google.createFromContact(candidate.resourceName)
        if (result) done.push({ resourceName: candidate.resourceName, idCustomer: result.idCustomer })
        else failed += 1
      } catch {
        failed += 1
      }
      setAddAllProgress({ done: index + 1, total: candidates.length })
    }

    setAddAllProgress(null)
    bulkRunningRef.current = false
    await refetch()
    return { added: done.length, failed, done }
  }

  /**
   * Bulk "Delete Selected" — removes the ticked Google contacts one at a time so
   * a stop request never leaves the batch half-processed.
   */
  const handleDeleteContacts = async (candidates: GoogleContactCandidate[]) => {
    if (candidates.length === 0) return { deleted: 0, failed: 0, done: [] }

    deleteCancelRef.current = false
    setDeleteProgress({ done: 0, total: candidates.length })

    const done: string[] = []
    let failed = 0

    for (let index = 0; index < candidates.length; index += 1) {
      if (deleteCancelRef.current) break
      const candidate = candidates[index]
      try {
        const outcome = await google.deleteContact(candidate)
        if (outcome.status === 'deleted') done.push(candidate.resourceName)
        else failed += 1
      } catch {
        failed += 1
      }
      setDeleteProgress({ done: index + 1, total: candidates.length })
    }

    setDeleteProgress(null)
    void refetch()
    return { deleted: done.length, failed, done }
  }

  /**
   * Bulk "Add Selected to Google" — pushes each ticked customer one at a time.
   * `pushCustomer` creates the Google contact (or updates the matched one) and
   * writes `#IDCustomer`; a multi-match comes back as `candidates` and counts as
   * a failure, because the picker has to choose the contact by hand.
   */
  const handlePushCustomers = async (customers: ComCustomerDTO[]) => {
    if (customers.length === 0) return { pushed: 0, failed: 0, done: [] as number[] }

    pushCancelRef.current = false
    setPushSelectedProgress({ done: 0, total: customers.length })

    const done: number[] = []
    let failed = 0

    for (let index = 0; index < customers.length; index += 1) {
      if (pushCancelRef.current) break
      const customer = customers[index]
      try {
        const outcome = await google.pushCustomer(customer)
        if (outcome.status === 'updated') done.push(customer.idCustomer)
        else failed += 1
      } catch {
        failed += 1
      }
      setPushSelectedProgress({ done: index + 1, total: customers.length })
    }

    setPushSelectedProgress(null)
    await refetch()
    return { pushed: done.length, failed, done }
  }

  const addToWorkOrder = async (idCustomer: number) => {
    setWorkOrderCustomerId(idCustomer)
    if (workOrderLookups) {
      setWorkOrderSheetOpen(true)
      return
    }
    try {
      setWorkOrderLookups(await loadLookupData())
      setWorkOrderSheetOpen(true)
    } catch {
      setWorkOrderCustomerId(null)
    }
  }

  const createWorkOrder = async (data: any) => {
    setWorkOrderSaving(true)
    try {
      await createWorkWork(data)
      setWorkOrderSheetOpen(false)
      setWorkOrderCustomerId(null)
    } finally {
      setWorkOrderSaving(false)
    }
  }

  // ---------------------------------------------------------------------------
  // -- Render ------------------------------------------------------------------
  // ---------------------------------------------------------------------------

  return (
    <>
      {/* ====================================================================== */}
      {/* Google Contacts sheet — global customer picker                         */}
      {/* ====================================================================== */}

      {/* Sheet for  Google Contacts */}
      <GoogleContactsPicker
        isOpen={isOpen}
        heading="Contacts"
        busy={google.busy}
        onLoad={google.loadGoogleContacts}
        onLoadCustomers={async () => customers}
        onPick={(candidate) => createFromContact(candidate)}
        onOpenCustomer={openCustomer}
        onPushCustomer={async (customer, resourceName) => {
          const outcome = await google.pushCustomer(
            customer,
            resourceName ? { resourceName } : undefined,
          )
          // Refresh the shared customer cache so every other view sees the new link
          if (outcome.status === 'updated') void refetch()
          return outcome
        }}
        onEditContact={async (candidate, changes) => {
          const outcome = await google.updateContact(candidate, changes)
          return outcome.status === 'updated'
        }}
        onDeleteContact={async (candidate) => {
          const outcome = await google.deleteContact(candidate)
          return outcome.status === 'deleted'
        }}
        onAddAllContacts={handleAddAllContacts}
        addAllProgress={addAllProgress}
        onCancelAddAll={() => {
          bulkCancelRef.current = true
        }}
        onDeleteContacts={handleDeleteContacts}
        deleteProgress={deleteProgress}
        onCancelDelete={() => {
          deleteCancelRef.current = true
        }}
        onPushCustomers={handlePushCustomers}
        pushSelectedProgress={pushSelectedProgress}
        onCancelPushSelected={() => {
          pushCancelRef.current = true
        }}
        onAddToWorkOrder={(idCustomer) => void addToWorkOrder(idCustomer)}
        linkedCustomer={linkedContact}
        onClose={handlePickerClose}
      />

      {workOrderLookups && workOrderCustomerId !== null && (
        <TabWorkOrderAddSheet
          isOpen={workOrderSheetOpen}
          onClose={() => setWorkOrderSheetOpen(false)}
          lookupData={workOrderLookups}
          saving={workOrderSaving}
          onCreate={(data) => void createWorkOrder(data)}
          initialCustomerId={workOrderCustomerId}
        />
      )}

      {/* ====================================================================== */}
      {/* Customer sheet — opened after create or existing customer selection    */}
      {/* ====================================================================== */}

      {/* Sheet for  Add Customer from a Google contact (save → Google link → order) */}
      <TabCustomerSheet
        isOpen={creatingContact !== null}
        onClose={() => setCreatingContact(null)}
        allowDelete={false}
        initialFirstname={creatingContact?.displayName ?? ''}
        initialPhone={creatingContact?.phone ? digitsOnly(creatingContact.phone) : ''}
        onCreated={(customer) => void handleContactCustomerCreated(customer)}
        onSaveAndOrder={(customer) => void handleContactCustomerCreated(customer, { order: true })}
      />

      {/* Sheet for  Customer created or opened from Google Contacts */}
      <TabCustomerSheet
        isOpen={customerSheetOpen}
        allowDelete={false}
        onClose={() => {
          setCustomerSheetOpen(false)
          setSelectedCustomer(null)
        }}
        customer={selectedCustomer}
        onCreated={(customer) => {
          setSelectedCustomer(customer)
          void refetch()
        }}
        onUpdated={(customer) => {
          setSelectedCustomer(customer)
          void refetch()
        }}
        onDeleted={() => {
          setCustomerSheetOpen(false)
          setSelectedCustomer(null)
          void refetch()
        }}
      />
    </>
  )
}
