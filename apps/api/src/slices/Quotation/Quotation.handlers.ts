//#region src/slices/Quotation/Quotation.handlers.ts
/**
 * Database interactions for the Quotation domain.
 * - Settings + status lookups (CRUD)
 * - Quotation headers with versioned revisions (grouped by Qtn_No)
 * - Free-text line items
 *
 * Quotations are standalone documents: they never touch Com_Main.
 */
//#endregion

import { eq, and, gte, lte, like, or, desc, asc } from 'drizzle-orm'
import { db } from '../../db/dbcontext.js'
import {
  quotationSettings,
  quotationStatus,
  quotation,
  quotationItem,
} from '../../db/schema/Quotation/Quotation.schema.js'
import { comCustomer } from '../../db/schema/Com/ComCustomer.schema.js'
import { comResources } from '../../db/schema/Com/ComResources.schema.js'
import type {
  QuotationSettingsDTO,
  UpdateQuotationSettingsInput,
  QuotationStatusDTO,
  CreateQuotationStatusInput,
  UpdateQuotationStatusInput,
  QuotationDTO,
  QuotationItemDTO,
  QuotationItemInput,
  CreateQuotationInput,
  UpdateQuotationInput,
  QuotationQueryParams,
  QuotationTotals,
} from './Quotation.types.js'

/** Status ID treated as editable in place (everything else creates a revision). */
const DRAFT_STATUS = 1

// -- Helpers -------------------------------------------------------------------

function round2(n: number): number {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100
}

function nowStamp(): number {
  return Math.floor(Date.now() / 1000)
}

/** Compute sub-total / VAT / total from line items (app-side, no triggers). */
export function computeTotals(items: QuotationItemInput[], vatPercent: number): QuotationTotals {
  const subTotal = round2(
    items.reduce((sum, it) => sum + (Number(it.qty) || 0) * (Number(it.price) || 0), 0),
  )
  const vatAmount = round2((subTotal * (Number(vatPercent) || 0)) / 100)
  const totalAmount = round2(subTotal + vatAmount)
  return { subTotal, vatAmount, totalAmount }
}

function itemTotal(item: QuotationItemInput): number {
  return round2((Number(item.qty) || 0) * (Number(item.price) || 0))
}

function fullCustomerName(firstname: string | null, lastname: string | null): string {
  return [firstname, lastname].filter((part) => part && part.length > 0).join(' ').trim()
}

// -- Settings ------------------------------------------------------------------

export async function getQuotationSettings(): Promise<QuotationSettingsDTO> {
  const rows = await db.select().from(quotationSettings).where(eq(quotationSettings.idSetting, 1)).limit(1)
  if (rows.length) return rows[0] as QuotationSettingsDTO
  // Safe default when the seed has not been applied yet.
  return {
    idSetting: 1,
    companyName: '',
    phone: null,
    address: null,
    email: null,
    trn: null,
    website: null,
    defaultVat: 5.0,
    footerNote: null,
    updatedAt: null,
  }
}

export async function updateQuotationSettings(input: UpdateQuotationSettingsInput): Promise<QuotationSettingsDTO> {
  const existing = await db.select({ id: quotationSettings.idSetting }).from(quotationSettings).where(eq(quotationSettings.idSetting, 1)).limit(1)
  const updates: any = { updatedAt: nowStamp() }
  if (input.companyName !== undefined) updates.companyName = input.companyName
  if (input.phone !== undefined) updates.phone = input.phone
  if (input.address !== undefined) updates.address = input.address
  if (input.email !== undefined) updates.email = input.email
  if (input.trn !== undefined) updates.trn = input.trn
  if (input.website !== undefined) updates.website = input.website
  if (input.defaultVat !== undefined) updates.defaultVat = input.defaultVat
  if (input.footerNote !== undefined) updates.footerNote = input.footerNote

  if (existing.length) {
    await db.update(quotationSettings).set(updates).where(eq(quotationSettings.idSetting, 1))
  } else {
    await db.insert(quotationSettings).values({ idSetting: 1, ...updates })
  }
  return getQuotationSettings()
}

// -- Status lookup -------------------------------------------------------------

export async function getQuotationStatuses(): Promise<QuotationStatusDTO[]> {
  return (await db.select().from(quotationStatus).orderBy(quotationStatus.sortOrder, quotationStatus.idStatus)) as QuotationStatusDTO[]
}

export async function getQuotationStatusById(id: number): Promise<QuotationStatusDTO | null> {
  const rows = await db.select().from(quotationStatus).where(eq(quotationStatus.idStatus, id)).limit(1)
  return (rows[0] as QuotationStatusDTO) || null
}

export async function createQuotationStatus(input: CreateQuotationStatusInput): Promise<QuotationStatusDTO> {
  const [row] = await db
    .insert(quotationStatus)
    .values({
      label: input.label,
      description: input.description ?? null,
      sortOrder: input.sortOrder ?? 0,
    })
    .returning()
  return row as QuotationStatusDTO
}

export async function updateQuotationStatus(id: number, input: UpdateQuotationStatusInput): Promise<QuotationStatusDTO | null> {
  const updates: any = {}
  if (input.label !== undefined) updates.label = input.label
  if (input.description !== undefined) updates.description = input.description
  if (input.sortOrder !== undefined) updates.sortOrder = input.sortOrder
  const [row] = await db.update(quotationStatus).set(updates).where(eq(quotationStatus.idStatus, id)).returning()
  return (row as QuotationStatusDTO) || null
}

export async function deleteQuotationStatus(id: number): Promise<QuotationStatusDTO | null> {
  const [row] = await db.delete(quotationStatus).where(eq(quotationStatus.idStatus, id)).returning()
  return (row as QuotationStatusDTO) || null
}

// -- Numbering -----------------------------------------------------------------

/**
 * Next Qtn_No for the year+month of `idd`, format QTN-YYMM-####.
 * The sequence continues from the highest number already used in that month,
 * regardless of whether older rows used the legacy QTN-YYYY-#### format.
 */
export async function nextQuotationNumber(idd?: number): Promise<string> {
  const now = new Date()
  const year = idd ? Math.floor(idd / 10000) : now.getFullYear()
  const month = idd ? Math.floor(idd / 100) % 100 : now.getMonth() + 1
  const prefix = `QTN-${String(year % 100).padStart(2, '0')}${String(month).padStart(2, '0')}-`

  // Match every quotation dated in that month (both legacy and new Qtn_No formats).
  const monthStart = year * 10000 + month * 100 + 1
  const monthEnd = year * 10000 + month * 100 + 31
  const rows = await db
    .select({ qtnNo: quotation.qtnNo })
    .from(quotation)
    .where(and(gte(quotation.idd, monthStart), lte(quotation.idd, monthEnd)))

  let maxSeq = 0
  for (const row of rows) {
    const suffix = row.qtnNo.split('-').pop() ?? ''
    const parsed = parseInt(suffix, 10)
    if (!Number.isNaN(parsed) && parsed > maxSeq) maxSeq = parsed
  }

  return `${prefix}${String(maxSeq + 1).padStart(4, '0')}`
}

// -- Quotation queries ---------------------------------------------------------

const headerSelection = {
  idQuotation: quotation.idQuotation,
  qtnNo: quotation.qtnNo,
  version: quotation.version,
  isLatest: quotation.isLatest,
  idd: quotation.idd,
  validUntil: quotation.validUntil,
  idCustomer: quotation.idCustomer,
  customerAddressOverride: quotation.customerAddress,
  customerTrnOverride: quotation.customerTrn,
  idSalesman: quotation.idSalesman,
  idLogin: quotation.idLogin,
  idStatus: quotation.idStatus,
  currency: quotation.currency,
  vatPercent: quotation.vatPercent,
  subTotal: quotation.subTotal,
  vatAmount: quotation.vatAmount,
  totalAmount: quotation.totalAmount,
  notes: quotation.notes,
  terms: quotation.terms,
  createdAt: quotation.createdAt,
  updatedAt: quotation.updatedAt,
  isDeleted: quotation.isDeleted,
  customerFirstname: comCustomer.firstname,
  customerLastname: comCustomer.lastname,
  customerAddress: comCustomer.address,
  customerPhone: comCustomer.phone1,
  customerTrn: comCustomer.trn,
  salesmanName: comResources.resourceName,
  statusLabel: quotationStatus.label,
}

function mapHeader(row: any): QuotationDTO {
  return {
    idQuotation: row.idQuotation,
    qtnNo: row.qtnNo,
    version: row.version,
    isLatest: row.isLatest,
    idd: row.idd,
    validUntil: row.validUntil,
    idCustomer: row.idCustomer,
    idSalesman: row.idSalesman,
    idLogin: row.idLogin,
    idStatus: row.idStatus,
    currency: row.currency,
    vatPercent: row.vatPercent,
    subTotal: row.subTotal,
    vatAmount: row.vatAmount,
    totalAmount: row.totalAmount,
    notes: row.notes,
    terms: row.terms,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    isDeleted: row.isDeleted,
    customerName: fullCustomerName(row.customerFirstname, row.customerLastname) || null,
    customerAddress: row.customerAddressOverride ?? row.customerAddress ?? null,
    customerPhone: row.customerPhone ?? null,
    customerTrn: row.customerTrnOverride ?? row.customerTrn ?? null,
    salesmanName: row.salesmanName ?? null,
    statusLabel: row.statusLabel ?? null,
  }
}

export async function getQuotations(params: QuotationQueryParams = {}): Promise<QuotationDTO[]> {
  const conditions: any[] = []
  if (!params.includeAllVersions) conditions.push(eq(quotation.isLatest, 1))
  if (!params.includeDeleted) conditions.push(eq(quotation.isDeleted, 0))
  if (params.from) conditions.push(gte(quotation.idd, params.from))
  if (params.to) conditions.push(lte(quotation.idd, params.to))
  if (params.idCustomer) conditions.push(eq(quotation.idCustomer, params.idCustomer))
  if (params.idStatus) conditions.push(eq(quotation.idStatus, params.idStatus))
  if (params.search) {
    const term = `%${params.search}%`
    conditions.push(
      or(
        like(quotation.qtnNo, term),
        like(quotation.notes, term),
        like(comCustomer.firstname, term),
        like(comCustomer.lastname, term),
      ),
    )
  }

  const rows = await db
    .select(headerSelection)
    .from(quotation)
    .leftJoin(comCustomer, eq(quotation.idCustomer, comCustomer.idCustomer))
    .leftJoin(comResources, eq(quotation.idSalesman, comResources.idResources))
    .leftJoin(quotationStatus, eq(quotation.idStatus, quotationStatus.idStatus))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(quotation.idd), desc(quotation.idQuotation))

  return rows.map(mapHeader)
}

export async function getQuotationById(id: number): Promise<QuotationDTO | null> {
  const rows = await db
    .select(headerSelection)
    .from(quotation)
    .leftJoin(comCustomer, eq(quotation.idCustomer, comCustomer.idCustomer))
    .leftJoin(comResources, eq(quotation.idSalesman, comResources.idResources))
    .leftJoin(quotationStatus, eq(quotation.idStatus, quotationStatus.idStatus))
    .where(eq(quotation.idQuotation, id))
    .limit(1)

  if (!rows.length) return null

  const items = await db
    .select()
    .from(quotationItem)
    .where(eq(quotationItem.idQuotation, id))
    .orderBy(asc(quotationItem.sortOrder), asc(quotationItem.idQuotationItem))

  return { ...mapHeader(rows[0]), items: items as QuotationItemDTO[] }
}

/** All versions sharing the same Qtn_No, newest first. */
export async function getQuotationHistory(id: number): Promise<QuotationDTO[]> {
  const base = await db.select({ qtnNo: quotation.qtnNo }).from(quotation).where(eq(quotation.idQuotation, id)).limit(1)
  if (!base.length) return []

  const rows = await db
    .select(headerSelection)
    .from(quotation)
    .leftJoin(comCustomer, eq(quotation.idCustomer, comCustomer.idCustomer))
    .leftJoin(comResources, eq(quotation.idSalesman, comResources.idResources))
    .leftJoin(quotationStatus, eq(quotation.idStatus, quotationStatus.idStatus))
    .where(eq(quotation.qtnNo, base[0].qtnNo))
    .orderBy(desc(quotation.version))

  return rows.map(mapHeader)
}

// -- Mutations -----------------------------------------------------------------

async function insertItems(idQuotation: number, items: QuotationItemInput[]): Promise<void> {
  if (!items.length) return
  await db.insert(quotationItem).values(
    items.map((item, index) => ({
      idQuotation,
      sortOrder: index,
      description: item.description ?? '',
      qty: Number(item.qty) || 0,
      price: Number(item.price) || 0,
      total: itemTotal(item),
    })),
  )
}

export async function createQuotation(input: CreateQuotationInput): Promise<QuotationDTO | null> {
  const settings = await getQuotationSettings()
  const vatPercent = input.vatPercent ?? settings.defaultVat ?? 5
  const items = input.items ?? []
  const totals = computeTotals(items, vatPercent)
  const qtnNo = await nextQuotationNumber(input.idd)
  const now = nowStamp()

  const [row] = await db
    .insert(quotation)
    .values({
      qtnNo,
      version: 1,
      isLatest: 1,
      idd: input.idd,
      validUntil: input.validUntil ?? null,
      idCustomer: input.idCustomer,
      customerAddress: input.customerAddress ?? null,
      customerTrn: input.customerTrn ?? null,
      idSalesman: input.idSalesman ?? null,
      idLogin: input.idLogin ?? 10,
      idStatus: input.idStatus ?? DRAFT_STATUS,
      currency: input.currency ?? 'AED',
      vatPercent,
      subTotal: totals.subTotal,
      vatAmount: totals.vatAmount,
      totalAmount: totals.totalAmount,
      notes: input.notes ?? null,
      terms: input.terms ?? null,
      createdAt: now,
      updatedAt: now,
      isDeleted: 0,
    })
    .returning()

  if (!row) return null
  await insertItems(row.idQuotation, items)

  return getQuotationById(row.idQuotation)
}

/** Clone a quotation into the next version and mark the old one as not latest. */
async function createRevision(current: QuotationDTO, input: UpdateQuotationInput): Promise<QuotationDTO | null> {
  const vatPercent = input.vatPercent ?? current.vatPercent
  const items: QuotationItemInput[] =
    input.items ??
    (current.items ?? []).map((it) => ({ description: it.description, qty: it.qty, price: it.price }))
  const totals = computeTotals(items, vatPercent)
  const now = nowStamp()

  const [row] = await db
    .insert(quotation)
    .values({
      qtnNo: current.qtnNo,
      version: current.version + 1,
      isLatest: 1,
      idd: input.idd ?? current.idd,
      validUntil: input.validUntil !== undefined ? input.validUntil : current.validUntil,
      idCustomer: input.idCustomer ?? current.idCustomer,
      customerAddress:
        input.customerAddress !== undefined ? input.customerAddress : current.customerAddress ?? null,
      customerTrn: input.customerTrn !== undefined ? input.customerTrn : current.customerTrn ?? null,
      idSalesman: input.idSalesman !== undefined ? input.idSalesman : current.idSalesman,
      idLogin: current.idLogin,
      idStatus: input.idStatus ?? current.idStatus,
      currency: input.currency ?? current.currency,
      vatPercent,
      subTotal: totals.subTotal,
      vatAmount: totals.vatAmount,
      totalAmount: totals.totalAmount,
      notes: input.notes !== undefined ? input.notes : current.notes,
      terms: input.terms !== undefined ? input.terms : current.terms,
      createdAt: now,
      updatedAt: now,
      isDeleted: 0,
    })
    .returning()

  if (!row) return null

  await insertItems(row.idQuotation, items)
  await db
    .update(quotation)
    .set({ isLatest: 0 })
    .where(and(eq(quotation.qtnNo, current.qtnNo), eq(quotation.idQuotation, current.idQuotation)))

  return getQuotationById(row.idQuotation)
}

/**
 * Update a quotation.
 * - Latest Draft is edited in place.
 * - Any other status creates a new revision (history is preserved).
 */
export async function updateQuotation(id: number, input: UpdateQuotationInput): Promise<QuotationDTO | null> {
  const current = await getQuotationById(id)
  if (!current) return null

  const contentFields: (keyof UpdateQuotationInput)[] = [
    'idd', 'validUntil', 'idCustomer', 'customerAddress', 'customerTrn', 'idSalesman', 'currency', 'vatPercent', 'notes', 'terms', 'items',
  ]
  const contentChanged = contentFields.some((key) => input[key] !== undefined)

  if (contentChanged && current.idStatus !== DRAFT_STATUS) {
    return createRevision(current, input)
  }

  const vatPercent = input.vatPercent ?? current.vatPercent
  const updates: any = { updatedAt: nowStamp() }
  if (input.idd !== undefined) updates.idd = input.idd
  if (input.validUntil !== undefined) updates.validUntil = input.validUntil
  if (input.idCustomer !== undefined) updates.idCustomer = input.idCustomer
  if (input.customerAddress !== undefined) updates.customerAddress = input.customerAddress
  if (input.customerTrn !== undefined) updates.customerTrn = input.customerTrn
  if (input.idSalesman !== undefined) updates.idSalesman = input.idSalesman
  if (input.idStatus !== undefined) updates.idStatus = input.idStatus
  if (input.currency !== undefined) updates.currency = input.currency
  if (input.notes !== undefined) updates.notes = input.notes
  if (input.terms !== undefined) updates.terms = input.terms

  if (input.vatPercent !== undefined || input.items !== undefined) {
    const items: QuotationItemInput[] =
      input.items ??
      (current.items ?? []).map((it) => ({ description: it.description, qty: it.qty, price: it.price }))
    const totals = computeTotals(items, vatPercent)
    updates.vatPercent = vatPercent
    updates.subTotal = totals.subTotal
    updates.vatAmount = totals.vatAmount
    updates.totalAmount = totals.totalAmount

    if (input.items !== undefined) {
      await db.delete(quotationItem).where(eq(quotationItem.idQuotation, id))
      await insertItems(id, items)
    }
  }

  await db.update(quotation).set(updates).where(eq(quotation.idQuotation, id))
  return getQuotationById(id)
}

/** Change status in place on the latest version (no revision). */
export async function setQuotationStatus(id: number, idStatus: number): Promise<QuotationDTO | null> {
  const [row] = await db
    .update(quotation)
    .set({ idStatus, updatedAt: nowStamp() })
    .where(eq(quotation.idQuotation, id))
    .returning()
  if (!row) return null
  return getQuotationById(id)
}

/** Soft delete (history is preserved). */
export async function deleteQuotation(id: number): Promise<QuotationDTO | null> {
  const [row] = await db
    .update(quotation)
    .set({ isDeleted: 1, isLatest: 0, updatedAt: nowStamp() })
    .where(eq(quotation.idQuotation, id))
    .returning()
  return (row as QuotationDTO) || null
}

/** Restore a soft-deleted quotation to the latest slot. */
export async function restoreQuotation(id: number): Promise<QuotationDTO | null> {
  const current = await getQuotationById(id)
  if (!current) return null
  await db
    .update(quotation)
    .set({ isDeleted: 0, isLatest: 1, updatedAt: nowStamp() })
    .where(eq(quotation.idQuotation, id))
  return getQuotationById(id)
}
