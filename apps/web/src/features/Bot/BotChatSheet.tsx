//#region web/src/features/Bot/BotChatSheet.tsx
/**
 * Staff-only chat sheet. Model tool calls are shown as a review card and never
 * write data until the staff member presses the matching Create button.
 *
 * Hierarchy:
 *   BotChatSheet            → staff AI chat (global sheet in AppLayout)
 *     ├─ Header             → title + New chat action
 *     ├─ Greeting           → personalised Hi bubble
 *     ├─ History            → user / assistant message bubbles
 *     ├─ Draft card         → add_customer / add_order / dial_customer review
 *     │   ├─ Fields         → editable FirstName/City/Phone or Customer/Bill/Date/Time
 *     │   ├─ Match label    → Work customer lookup status
 *     │   └─ Actions        → Cancel / Edit-Done / Create
 *     ├─ Status             → Thinking / Saving / Error banner
 *     └─ Composer           → textarea + Send (blocked while draft open)
 */
//#endregion

import { useEffect, useRef, useState } from 'react'
import { Bot, Check, LoaderCircle, Pencil, Phone, RotateCcw, Send } from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { formatPhone } from '@/lib/format'
import { createComCustomer } from '../Com/Customer/Customer.api'
import { useAuthStore } from '../Auth'
import { toTelHref } from '../Com/Customer/Tab/TabCustomerDialer/TabCustomerDialer.utils'
import { createWorkWork } from '../Work/Work.api'
import { loadLookupData } from '../Work/Work.utils'
import type { LookupData } from '../Work/Work.types'
import { buildBotWorkOrderPayload, resolveBotWorkCustomer } from './Bot.utils'
import { sendBotChat } from './Bot.api'
import { useBotChatStore } from './Bot.store'
import type { BotChatSeed } from './Bot.store'
import type { BotChatMessage, BotProposal } from './Bot.types'

/** Greeting bubble text — personalised with whoever is signed in. */
function greetingFor(name: string | null | undefined): string {
  const who = (name ?? '').trim()
  return who ? `Hi ${who}, how can I help you?` : 'Hi, how can I help you?'
}

function proposalTitle(proposal: BotProposal): string {
  if (proposal.type === 'add_customer') return 'New customer draft'
  if (proposal.type === 'add_order') return 'New work order draft'
  return `Call ${proposal.input.customerName}`
}

/** One editable draft-card field. */
interface DraftField {
  key: string
  label: string
  required?: boolean
  placeholder?: string
  inputMode?: 'tel' | 'email'
}

/** Draft card fields per proposal type, in the order the staff member reads them. */
const CUSTOMER_DRAFT_FIELDS: DraftField[] = [
  { key: 'firstName', label: 'First Name', required: true },
  { key: 'lastName', label: 'Last Name' },
  { key: 'phone1', label: 'Phone 1', inputMode: 'tel' },
  { key: 'phone2', label: 'Phone 2', inputMode: 'tel' },
  { key: 'city', label: 'City', placeholder: 'Dhaid (default)' },
  { key: 'address', label: 'Address', placeholder: '- (default)' },
  { key: 'email', label: 'Email', inputMode: 'email' },
]

const ORDER_DRAFT_FIELDS: DraftField[] = [
  { key: 'customerName', label: 'Customer', required: true },
  { key: 'customerPhone', label: 'Phone', inputMode: 'tel' },
  { key: 'billNo', label: 'Bill no.' },
  { key: 'dateOrder', label: 'Order date', placeholder: 'YYYY-MM-DD' },
  { key: 'timeOrder', label: 'Order time', placeholder: 'HH:mm' },
]

/** Proposal input -> editable text values (every field becomes a string). */
function draftFromProposal(proposal: BotProposal): Record<string, string> | null {
  if (proposal.type === 'add_customer') {
    return {
      firstName: proposal.input.firstName ?? '',
      lastName: proposal.input.lastName ?? '',
      phone1: proposal.input.phone1 ?? '',
      phone2: proposal.input.phone2 ?? '',
      city: proposal.input.city ?? '',
      address: proposal.input.address ?? '',
      email: proposal.input.email ?? '',
    }
  }
  if (proposal.type === 'add_order') {
    return {
      customerName: proposal.input.customerName ?? '',
      customerPhone: proposal.input.customerPhone ?? '',
      billNo: proposal.input.billNo ?? '',
      dateOrder: proposal.input.dateOrder ?? '',
      timeOrder: proposal.input.timeOrder ?? '',
    }
  }
  return null
}

/** Edited text values -> proposal input (a cleared optional field becomes null). */
function proposalFromDraft(proposal: BotProposal, draft: Record<string, string>): BotProposal {
  const text = (key: string) => (draft[key] ?? '').trim()
  if (proposal.type === 'add_customer') {
    return {
      type: 'add_customer',
      input: {
        firstName: text('firstName'),
        lastName: text('lastName') || null,
        phone1: text('phone1') || null,
        phone2: text('phone2') || null,
        city: text('city') || null,
        address: text('address') || null,
        email: text('email') || null,
      },
    }
  }
  if (proposal.type === 'add_order') {
    return {
      type: 'add_order',
      input: {
        customerName: text('customerName'),
        customerPhone: text('customerPhone') || undefined,
        billNo: text('billNo') || null,
        dateOrder: text('dateOrder') || undefined,
        timeOrder: text('timeOrder') || undefined,
      },
    }
  }
  return proposal
}

/** Blocks Create while an edited value is missing or malformed. */
function draftProblem(proposal: BotProposal, draft: Record<string, string>): string | null {
  const text = (key: string) => (draft[key] ?? '').trim()
  if (proposal.type === 'add_customer') {
    return text('firstName') ? null : 'First Name is required.'
  }
  if (proposal.type === 'add_order') {
    if (!text('customerName')) return 'Customer name is required.'
    if (text('dateOrder') && !/^\d{4}-\d{2}-\d{2}$/.test(text('dateOrder'))) return 'Use YYYY-MM-DD for the order date.'
    if (text('timeOrder') && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(text('timeOrder'))) return 'Use HH:mm (24-hour) for the order time.'
  }
  return null
}

export function BotChatSheet() {
  const isOpen = useBotChatStore((state) => state.isOpen)
  const close = useBotChatStore((state) => state.close)
  const seed = useBotChatStore((state) => state.seed)
  const consumeSeed = useBotChatStore((state) => state.consumeSeed)
  const [messages, setMessages] = useState<BotChatMessage[]>([])
  const [proposal, setProposal] = useState<BotProposal | null>(null)
  // Editable copy of the draft card: null until the staff member opens Edit.
  const [draft, setDraft] = useState<Record<string, string> | null>(null)
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [executing, setExecuting] = useState(false)
  const [saveOutcomeUnknown, setSaveOutcomeUnknown] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [workLookupData, setWorkLookupData] = useState<LookupData | null>(null)
  const [lookupBusy, setLookupBusy] = useState(false)
  // Google contact that started this conversation (Contacts picker row): the confirmed
  // draft must create the customer through the linked path so the Google link survives.
  const [googleLink, setGoogleLink] = useState<{
    resourceName: string
    create: NonNullable<BotChatSeed['createLinkedCustomer']>
  } | null>(null)
  // Seed already turned into a question — StrictMode mounts effects twice
  const seedSentRef = useRef<BotChatSeed | null>(null)
  const user = useAuthStore((state) => state.user)
  const sessionExpired = useAuthStore((state) => state.sessionExpired)
  const bottomRef = useRef<HTMLDivElement>(null)

  // What the card shows and what Create would save: the edited values once Edit is used.
  const preview: BotProposal | null = proposal && draft && proposal.type !== 'dial_customer'
    ? proposalFromDraft(proposal, draft)
    : proposal

  const workCustomerMatch = preview?.type === 'add_order' && workLookupData
    ? resolveBotWorkCustomer(preview.input, workLookupData.workCustomers)
    : null

  // Blocks Create while an edited field is missing or malformed.
  const previewProblem = draft && preview && preview.type !== 'dial_customer'
    ? draftProblem(preview, draft)
    : null

  // A new draft always starts from the model's values, with Edit closed.
  useEffect(() => {
    setEditing(false)
    setDraft(proposal && proposal.type !== 'dial_customer' ? draftFromProposal(proposal) : null)
  }, [proposal])

  useEffect(() => {
    let active = true
    if (proposal?.type !== 'add_order') {
      setWorkLookupData(null)
      setLookupBusy(false)
      return () => { active = false }
    }

    setWorkLookupData(null)
    setLookupBusy(true)
    void loadLookupData()
      .then((data) => { if (active) setWorkLookupData(data) })
      .catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'Could not load Work customer records.') })
      .finally(() => { if (active) setLookupBusy(false) })

    return () => { active = false }
  }, [proposal])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })
  }, [messages, proposal, error])

  const startNewChat = () => {
    setMessages([])
    setProposal(null)
    setDraft(null)
    setEditing(false)
    setError(null)
    setSaveOutcomeUnknown(false)
    setGoogleLink(null)
    setText('')
  }

  // A rejected token ends the session: close the sheet and clear the draft so the
  // sign-in page is not covered by a stale conversation or an unconfirmable draft.
  useEffect(() => {
    if (!sessionExpired) return
    startNewChat()
    close()
  }, [sessionExpired, close])

  /**
   * Send one message. `history` is passed explicitly so a seeded question can start a
   * fresh conversation in the same tick — a state update would not be visible yet.
   */
  const sendMessage = async (content: string, history: BotChatMessage[]) => {
    const next = [...history, { role: 'user' as const, content }].slice(-16)
    setMessages(next)
    setText('')
    setError(null)
    setBusy(true)
    try {
      const response = await sendBotChat(next)
      const reply = response.reply || (response.proposal ? 'Review this draft before saving.' : 'Tell me what you would like to do next.')
      setMessages((current) => [...current, { role: 'assistant' as const, content: reply }].slice(-16))
      setProposal(response.proposal)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The assistant could not answer right now.')
    } finally {
      setBusy(false)
    }
  }

  const send = () => {
    const content = text.trim()
    if (!content || busy || executing || proposal) return
    void sendMessage(content, messages)
  }

  // A page can hand over a ready question (a Google Contacts row, …). Seed it once: the
  // sheet opens on a fresh conversation and sends the text immediately, so a single tap
  // in the picker lands on the review card instead of an empty chat.
  useEffect(() => {
    if (!isOpen || !seed || seedSentRef.current === seed) return
    seedSentRef.current = seed
    startNewChat()
    if (seed.googleResourceName && seed.createLinkedCustomer) {
      setGoogleLink({ resourceName: seed.googleResourceName, create: seed.createLinkedCustomer })
    }
    consumeSeed()
    void sendMessage(seed.text, [])
  }, [isOpen, seed, consumeSeed])

  const confirmProposal = async () => {
    // Save exactly what the card shows — including any correction made with Edit.
    const target = preview
    if (!target || target.type === 'dial_customer' || executing) return

    if (draft) {
      const problem = draftProblem(target, draft)
      if (problem) {
        setError(problem)
        return
      }
    }

    let lookupData: LookupData | null = null
    let matchedCustomer = null
    if (target.type === 'add_order') {
      if (!workLookupData) {
        setError('Customer records are still loading. Wait and review the match before saving.')
        return
      }
      lookupData = workLookupData
      const match = resolveBotWorkCustomer(target.input, lookupData.workCustomers)
      if (match.status !== 'found') {
        const message = match.status === 'none'
          ? 'No exact Work customer match was found. Create the customer first or correct the name.'
          : match.status === 'ambiguous'
            ? 'More than one Work customer has that name. Add the correct phone number to identify the record.'
            : 'The phone number contains no digits. Enter a valid customer phone number.'
        setError(message)
        return
      }
      matchedCustomer = match.customer
    }

    setExecuting(true)
    setError(null)
    setSaveOutcomeUnknown(false)
    try {
      let message: string
      if (target.type === 'add_customer') {
        // Started from a Google Contacts row: create through the linked path so
        // Com_Customer keeps GoogleResourceName/ETag (it also reuses a customer whose
        // phone already matches instead of creating a duplicate). The corrected fields
        // travel as overrides so an edit is not silently ignored.
        const linked = googleLink
          ? await googleLink.create(googleLink.resourceName, {
              firstname: target.input.firstName,
              lastname: target.input.lastName ?? null,
              phone1: target.input.phone1 ?? null,
              phone2: target.input.phone2 ?? null,
              city: target.input.city ?? null,
              address: target.input.address ?? null,
              email: target.input.email ?? null,
            })
          : null
        if (linked) {
          const tagNote = linked.googleTagged === false
            ? ' Google was not updated with the customer number — push it from the customer sheet.'
            : ''
          message = linked.created
            ? `Customer #${linked.idCustomer} created from Google Contacts: ${linked.customerName}.${tagNote}`
            : `Customer #${linked.idCustomer} already existed and is now linked to Google Contacts: ${linked.customerName}.${tagNote}`
          setGoogleLink(null)
        } else {
          const data = await createComCustomer({
            firstname: target.input.firstName,
            lastname: target.input.lastName ?? null,
            phone1: target.input.phone1 ?? null,
            phone2: target.input.phone2 ?? null,
            city: target.input.city ?? 'Dhaid',
            address: target.input.address ?? '-',
            email: target.input.email ?? null,
            idDirector: 10,
            sale: true,
            work: true,
            parts: true,
            bulk: true,
          })
          const unlinked = googleLink
            ? ' The Google contact was not linked — open the customer and link it from Google Contacts.'
            : ''
          message = `Customer #${data.idCustomer} created: ${[data.firstname, data.lastname].filter(Boolean).join(' ')}.${unlinked}`
          setGoogleLink(null)
        }
      } else {
        const data = await createWorkWork(buildBotWorkOrderPayload(target.input, matchedCustomer!, user, lookupData!))
        message = `Work order #${data.idWork} created for ${matchedCustomer!.customerName}.`
      }
      setMessages((current) => [...current, { role: 'assistant' as const, content: message }].slice(-16))
      setProposal(null)
      setSaveOutcomeUnknown(false)
      // A customer created from the Contacts picker returns the staff member to that
      // list (the picker marks the row as a customer). Pause so the result is readable.
      if (target.type === 'add_customer' && googleLink) {
        window.setTimeout(() => close(), 1200)
      }
    } catch (cause) {
      setSaveOutcomeUnknown(true)
      setError(cause instanceof Error ? cause.message : 'Save status is unknown. Check the records before trying again.')
    } finally {
      setExecuting(false)
    }
  }

  const cancelProposal = () => {
    const cancelMessage = proposal?.type === 'dial_customer'
      ? 'Call card closed.'
      : saveOutcomeUnknown
        ? 'Draft cleared. Check the customer or work-order list before trying again; the previous save result was unknown.'
        : 'Draft canceled. Nothing was saved.'
    setProposal(null)
    setError(null)
    setSaveOutcomeUnknown(false)
    setMessages((current) => [...current, { role: 'assistant' as const, content: cancelMessage }].slice(-16))
  }

  return (
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) close() }}>
      <SheetContent side="bottom" className="top-[6vh] z-[60] flex h-[94vh] flex-col gap-0 overflow-hidden rounded-t-2xl border-0 bg-slate-50 p-0 sm:top-[8vh] sm:h-[92vh]">
        {/* Sheet for staff AI assistant */}
        <SheetHeader className="border-b bg-white px-4 py-3 pr-14 text-left">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Bot size={20} className="text-sky-700" aria-hidden="true" />
              <div>
                <SheetTitle className="text-base">WasRef AI</SheetTitle>
                <p className="text-xs text-slate-500">Staff actions · review before saving</p>
              </div>
            </div>
            {/* Button for New chat */}
            <button
              type="button"
              onClick={startNewChat}
              disabled={busy || executing || saveOutcomeUnknown}
              aria-label="Start new chat"
              title={saveOutcomeUnknown ? 'Cancel the draft after checking the record list' : 'New chat'}
              className="rounded-md p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
            >
              <RotateCcw size={17} />
            </button>
          </div>
        </SheetHeader>

        {/* Chat history */}
        <div className="flex-1 space-y-3 overflow-y-auto px-3 py-4 sm:px-5">
          {/* Greeting bubble — personalised with the signed-in user */}
          <div className="flex justify-start">
            <div className="max-w-[88%] whitespace-pre-wrap rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm">
              {greetingFor(user?.fullName || user?.username)}
            </div>
          </div>

          {messages.map((message, index) => (
            <div key={`${index}-${message.role}`} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm shadow-sm ${message.role === 'user' ? 'bg-sky-700 text-white' : 'border border-slate-200 bg-white text-slate-800'}`}>
                {message.content}
              </div>
            </div>
          ))}

          {/* Card for tap-to-call numbers (numbers read from the customer record) */}
          {proposal?.type === 'dial_customer' && (
            <section className="mx-auto w-full max-w-xl rounded-xl border border-sky-300 bg-sky-50 p-3 shadow-sm" aria-label={proposalTitle(proposal)}>
              <div className="mb-2 flex items-center gap-2 font-semibold text-slate-900">
                <Phone size={17} className="text-sky-700" aria-hidden="true" />
                {proposalTitle(proposal)} · #{proposal.input.customerId}
              </div>
              <div className="space-y-2">
                {proposal.input.phones.map((phone) => {
                  const href = toTelHref(phone.value)
                  if (!href) return null
                  return (
                    /* Button for Call phone number */
                    <a
                      key={`${phone.label}-${phone.value}`}
                      href={href}
                      className="flex items-center justify-between gap-3 rounded-lg bg-sky-700 px-3 py-2.5 text-sm font-semibold text-white hover:bg-sky-800"
                    >
                      <span>{phone.label}</span>
                      <span dir="ltr" className="tabular-nums">{formatPhone(phone.value)}</span>
                    </a>
                  )
                })}
              </div>
              <p className="mt-2 text-xs text-slate-600">Numbers come from the customer record. Tapping opens the phone app; WasRef does not place the call itself.</p>
              {/* Button for Close call card */}
              <button type="button" onClick={cancelProposal} className="mt-3 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700">
                Close
              </button>
            </section>
          )}

          {proposal && proposal.type !== 'dial_customer' && preview && preview.type !== 'dial_customer' && (
            <section className="mx-auto w-full max-w-xl rounded-xl border border-amber-300 bg-amber-50 p-3 shadow-sm" aria-label={proposalTitle(proposal)}>
              <div className="mb-2 flex items-center gap-2 font-semibold text-slate-900">
                <Check size={17} className="text-amber-700" aria-hidden="true" />
                {proposalTitle(proposal)}
              </div>
              {editing && draft ? (
                <div className="space-y-1.5">
                  {(preview.type === 'add_customer' ? CUSTOMER_DRAFT_FIELDS : ORDER_DRAFT_FIELDS).map((field) => (
                    /* Label for  Draft field */
                    <label key={field.key} className="block">
                      <span className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                        {field.label}{field.required ? ' *' : ''}
                      </span>
                      {/* Input for  Draft field */}
                      <input
                        value={draft[field.key] ?? ''}
                        onChange={(event) => {
                          const value = event.target.value
                          setDraft((current) => ({ ...(current ?? {}), [field.key]: value }))
                        }}
                        inputMode={field.inputMode}
                        placeholder={field.placeholder}
                        className="mt-0.5 w-full rounded-lg border border-amber-300 bg-white px-2 py-1.5 text-sm outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-100"
                      />
                    </label>
                  ))}
                </div>
              ) : preview.type === 'add_customer' ? (
                <dl className="grid grid-cols-[90px_1fr] gap-x-2 gap-y-1 text-sm">
                  <dt className="text-slate-500">Name</dt><dd>{[preview.input.firstName, preview.input.lastName].filter(Boolean).join(' ')}</dd>
                  {preview.input.phone1 && <><dt className="text-slate-500">Phone</dt><dd>{preview.input.phone1}</dd></>}
                  {preview.input.phone2 && <><dt className="text-slate-500">Phone 2</dt><dd>{preview.input.phone2}</dd></>}
                  <dt className="text-slate-500">City</dt><dd>{preview.input.city ?? 'Dhaid (default)'}</dd>
                  <dt className="text-slate-500">Address</dt><dd>{preview.input.address ?? '- (default)'}</dd>
                  {preview.input.email && <><dt className="text-slate-500">Email</dt><dd>{preview.input.email}</dd></>}
                </dl>
              ) : (
                <dl className="grid grid-cols-[90px_1fr] gap-x-2 gap-y-1 text-sm">
                  <dt className="text-slate-500">Customer</dt><dd>{preview.input.customerName}</dd>
                  {preview.input.customerPhone && <><dt className="text-slate-500">Phone</dt><dd>{preview.input.customerPhone}</dd></>}
                  {preview.input.billNo && <><dt className="text-slate-500">Bill no.</dt><dd>{preview.input.billNo}</dd></>}
                  {preview.input.dateOrder && <><dt className="text-slate-500">Order date</dt><dd>{preview.input.dateOrder}</dd></>}
                  {preview.input.timeOrder && <><dt className="text-slate-500">Order time</dt><dd>{preview.input.timeOrder}</dd></>}
                </dl>
              )}
              {preview.type === 'add_order' && (
                <div className="mt-2 text-sm" role="status">
                  {lookupBusy && <p className="text-slate-500">Checking the exact Work customer match…</p>}
                  {workCustomerMatch?.status === 'found' && <p className="font-medium text-emerald-800">Matched: {workCustomerMatch.customer.customerName} · #{workCustomerMatch.customer.idCustomer}</p>}
                  {workCustomerMatch?.status === 'none' && <p className="text-red-700">No exact Work customer found. Create the customer first or correct the name.</p>}
                  {workCustomerMatch?.status === 'ambiguous' && <p className="text-red-700">More than one match. Cancel and include the correct phone number.</p>}
                  {workCustomerMatch?.status === 'invalid_phone' && <p className="text-red-700">The phone number contains no digits. Cancel and provide a valid number.</p>}
                </div>
              )}
              {previewProblem && (
                /* Label for  Draft problem */
                <p className="mt-2 text-xs font-medium text-red-700" role="alert">{previewProblem}</p>
              )}
              {preview.type === 'add_customer' ? (
                <p className="mt-2 text-xs text-slate-600">New customers use WasRef’s standard settings: Sales, Work, Parts, and Bulk enabled; Director #10. Nothing is saved until you choose Create.</p>
              ) : (
                <p className="mt-2 text-xs text-slate-600">Unshown order fields use WasRef defaults for record date, status, stage, director, executor, and helper. Nothing is saved until you choose Create.</p>
              )}
              <div className="mt-3 flex gap-2">
                {/* Button for Cancel draft */}
                <button type="button" onClick={cancelProposal} disabled={executing} className="flex-1 rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs font-medium text-slate-700 disabled:opacity-50">
                  Cancel draft
                </button>
                {/* Button for Edit/Done draft */}
                <button
                  type="button"
                  onClick={() => setEditing((current) => !current)}
                  disabled={executing}
                  className="flex items-center justify-center gap-1 rounded-lg border border-amber-400 bg-white px-2 py-2 text-xs font-semibold text-amber-800 disabled:opacity-50"
                  aria-pressed={editing}
                >
                  {editing ? <Check size={14} /> : <Pencil size={14} />}
                  {editing ? 'Done' : 'Edit'}
                </button>
                {/* Button for Confirm action */}
                <button type="button" onClick={() => void confirmProposal()} disabled={executing || saveOutcomeUnknown || !!previewProblem || (preview.type === 'add_order' && (lookupBusy || workCustomerMatch?.status !== 'found'))} className="flex-1 rounded-lg bg-emerald-700 px-2 py-2 text-sm font-semibold text-white disabled:opacity-50">
                  {executing ? 'Saving…' : saveOutcomeUnknown ? 'Check list before retrying' : preview.type === 'add_customer' ? 'Create customer' : 'Create work order'}
                </button>
              </div>
            </section>
          )}

          {busy && (
            <div className="flex items-center gap-2 text-sm text-slate-500" role="status">
              <LoaderCircle size={16} className="animate-spin" /> Thinking…
            </div>
          )}
          {executing && <p className="text-center text-xs text-slate-500" role="status">Saving your confirmed draft…</p>}
          {error && (
            <div className="mx-auto max-w-xl rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
              {error}
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <form className="border-t bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5" onSubmit={(event) => { event.preventDefault(); send() }}>
          <div className="mx-auto flex max-w-xl items-end gap-2">
            {/* Label for Chat message */}
            <label className="sr-only" htmlFor="wasref-bot-message">Message the WasRef assistant</label>
            {/* Input for Chat message */}
            <textarea
              id="wasref-bot-message"
              value={text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void send() } }}
              disabled={busy || executing || !!proposal}
              maxLength={3000}
              rows={2}
              placeholder={proposal ? 'Confirm or cancel the draft above first…' : 'Ask about customers, orders, products or totals…'}
              className="max-h-32 min-h-11 flex-1 resize-y rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-100 disabled:bg-slate-100"
            />
            {/* Button for Send message */}
            <button
              type="submit"
              disabled={!text.trim() || busy || executing || !!proposal}
              aria-label="Send message"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-sky-700 text-white hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send size={18} />
            </button>
          </div>
          <p className="mx-auto mt-1 max-w-xl text-[11px] text-slate-500">Customer and order details are sent to the configured AI model. Review every proposed value before saving.</p>
        </form>
      </SheetContent>
    </Sheet>
  )
}
