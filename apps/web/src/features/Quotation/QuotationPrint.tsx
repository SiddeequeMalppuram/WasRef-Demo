//#region apps/web/src/features/Quotation/QuotationPrint.tsx
/**
 * Print-ready A4 quotation document.
 * Route: /quotation/print/:id
 *
 * Uses the browser print dialog (Save as PDF) — no server-side PDF dependency.
 */
//#endregion

import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Loader2, Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AibCardError } from '@/core/AibComponents/AibCard'
import { formatDecimal, formatIDDDateShort } from '@/core/lib/Aib.utils'
import { getQuotation, getQuotationSettings } from './Quotation.api'
import type { QuotationDTO, QuotationSettingsDTO } from './Quotation.types'

const PRINT_CSS = `
@media print {
  body * { visibility: hidden !important; }
  .qtn-print-root, .qtn-print-root * { visibility: visible !important; }
  .qtn-print-root { position: absolute; left: 0; top: 0; width: 210mm; box-shadow: none !important; }
  .no-print { display: none !important; }
  @page { size: A4; margin: 0; }
}
`

interface QuotationPrintProps {
  /** Open the browser print dialog automatically once rendered. Defaults to true. */
  autoPrint?: boolean
}

export function QuotationPrint({ autoPrint = true }: QuotationPrintProps) {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [quotation, setQuotation] = useState<QuotationDTO | null>(null)
  const [settings, setSettings] = useState<QuotationSettingsDTO | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const printedRef = useRef(false)

  useEffect(() => {
    const numericId = Number(id)
    if (!numericId) {
      setError('Invalid quotation ID.')
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    Promise.all([getQuotation(numericId), getQuotationSettings()])
      .then(([qtn, cfg]) => {
        if (cancelled) return
        if (!qtn) {
          setError('Quotation not found.')
        } else {
          setQuotation(qtn)
          setSettings(cfg)
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load quotation.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id])

  // Use the quotation number as the document title so the browser's
  // "Save as PDF" dialog defaults the file name to QTN-YYMM-####.
  useEffect(() => {
    if (!quotation) return
    const previousTitle = document.title
    document.title = quotation.qtnNo
    return () => {
      document.title = previousTitle
    }
  }, [quotation])

  // Optionally open the print dialog once after the document renders.
  useEffect(() => {
    if (!autoPrint) return
    if (!loading && quotation && !printedRef.current) {
      printedRef.current = true
      const timer = setTimeout(() => window.print(), 400)
      return () => clearTimeout(timer)
    }
  }, [loading, quotation, autoPrint])

  if (loading) {
    return (
      <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
        {/* Icon for Loading */}
        <Loader2 size={16} className="animate-spin" /> Loading quotation…
      </div>
    )
  }

  if (error || !quotation) {
    return (
      <div className="p-6">
        {/* AibCard for Error */}
        <AibCardError error={error ?? 'Quotation not found.'} />
      </div>
    )
  }

  const items = (quotation.items ?? []).slice().sort((a, b) => a.sortOrder - b.sortOrder)
  const companyName = settings?.companyName ?? 'Company'

  return (
    <div className="p-3">
      {/* Style for Print Layout */}
      <style>{PRINT_CSS}</style>

      <div className="no-print mb-3 flex items-center gap-2">
        {/* Button for Back */}
        <Button type="button" variant="outline" size="sm" onClick={() => navigate('/quotation')}>
          <ArrowLeft size={14} className="mr-1" /> Back
        </Button>
        {/* Button for Print */}
        <Button type="button" size="sm" onClick={() => window.print()}>
          <Printer size={14} className="mr-1" /> Print / Save PDF
        </Button>
      </div>

      <div className="qtn-print-root mx-auto bg-white text-black shadow-xl w-[210mm] min-h-[297mm] p-[12mm] text-[13px] leading-snug">
        {/* Document */}
        <div className="flex items-start justify-between gap-4">
          <div>
            {/* Text for Document Title */}
            <h1 className="text-3xl tracking-wide font-serif text-slate-800">Quotation</h1>
          </div>
          <div className="bg-[#1a1a1a] text-white px-5 py-3 text-right min-w-[150px]">
            {/* Text for Company Name */}
            <div className="text-base font-bold leading-tight">{companyName}</div>
            {settings?.website && <div className="text-[11px] opacity-80">{settings.website}</div>}
          </div>
        </div>

        {/* To / From */}
        <div className="mt-6 grid grid-cols-2 gap-6">
          <div>
            {/* Text for To Label */}
            <div className="text-[#f7941d] font-semibold mb-1">To:</div>
            <div className="font-semibold">{quotation.customerName ?? '—'}</div>
            {quotation.customerAddress && <div>{quotation.customerAddress}</div>}
            {quotation.customerPhone && <div>{quotation.customerPhone}</div>}
            {quotation.customerTrn && <div>TRN: {quotation.customerTrn}</div>}
          </div>
          <div>
            {/* Text for From Label */}
            <div className="text-[#f7941d] font-semibold mb-1">From:</div>
            <div className="font-semibold">{companyName}</div>
            {settings?.phone && <div>Mobile: {settings.phone}</div>}
            {settings?.address && <div>{settings.address}</div>}
            {settings?.email && <div>{settings.email}</div>}
            {settings?.trn && <div>TRN: {settings.trn}</div>}
          </div>
        </div>

        {/* Dates */}
        <div className="mt-4 flex justify-end gap-6 text-[12px]">
          <div>
            {/* Text for Quotation No */}
            <span className="text-slate-500">No: </span>
            <span className="font-semibold">{quotation.qtnNo}</span>
          </div>
          <div>
            {/* Text for Quotation Date */}
            <span className="text-slate-500">DATE: </span>
            <span className="font-semibold">{formatIDDDateShort(quotation.idd)}</span>
          </div>
          {quotation.validUntil && (
            <div>
              {/* Text for Valid Until */}
              <span className="text-slate-500">VALID: </span>
              <span className="font-semibold">{formatIDDDateShort(quotation.validUntil)}</span>
            </div>
          )}
        </div>

        {/* Items */}
        <table className="mt-4 w-full border-collapse text-[12px]">
          <thead>
            <tr className="bg-[#f7941d] text-white">
              {/* Table Header for Description */}
              <th className="border border-[#f7941d] px-2 py-1.5 text-left font-semibold">DESCRIPTION</th>
              {/* Table Header for Quantity */}
              <th className="w-[70px] border border-[#f7941d] px-2 py-1.5 text-center font-semibold">QUANTITY</th>
              {/* Table Header for Price */}
              <th className="w-[90px] border border-[#f7941d] px-2 py-1.5 text-right font-semibold">PRICE</th>
              {/* Table Header for Total */}
              <th className="w-[100px] border border-[#f7941d] px-2 py-1.5 text-right font-semibold">TOTAL</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.idQuotationItem} className="bg-slate-50">
                <td className="border border-slate-200 px-2 py-1.5 whitespace-pre-wrap">{item.description}</td>
                <td className="border border-slate-200 px-2 py-1.5 text-center tabular-nums">{formatDecimal(item.qty)}</td>
                <td className="border border-slate-200 px-2 py-1.5 text-right tabular-nums">{formatDecimal(item.price)}</td>
                <td className="border border-slate-200 px-2 py-1.5 text-right tabular-nums">{formatDecimal(item.total)}</td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={4} className="border border-slate-200 px-2 py-4 text-center text-slate-400">
                  No items.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Totals */}
        <div className="mt-0 flex justify-end">
          <div className="w-[240px] text-[12px]">
            <div className="flex justify-between bg-slate-100 px-3 py-1.5">
              {/* Label for Sub-Total */}
              <span className="font-semibold">Sub-Total:</span>
              <span className="tabular-nums">{formatDecimal(quotation.subTotal)}</span>
            </div>
            <div className="flex justify-between bg-slate-100 px-3 py-1.5">
              {/* Label for VAT */}
              <span className="font-semibold">VAT @{quotation.vatPercent}%:</span>
              <span className="tabular-nums">{formatDecimal(quotation.vatAmount)}</span>
            </div>
            <div className="flex justify-between bg-[#f7941d] text-white px-3 py-1.5">
              {/* Label for Total Amount */}
              <span className="font-bold">Total Amount</span>
              <span className="tabular-nums font-bold">{formatDecimal(quotation.totalAmount)}</span>
            </div>
          </div>
        </div>

        {/* Footer notes */}
        <div className="mt-6 space-y-1 text-[11px]">
          {quotation.salesmanName && (
            <div>
              {/* Text for Prepared By */}
              <span className="font-semibold">Quotation prepared by:</span> {quotation.salesmanName}
            </div>
          )}
          {quotation.notes && <div className="whitespace-pre-wrap">{quotation.notes}</div>}
          {quotation.terms && (
            <div className="whitespace-pre-wrap">
              {/* Text for Terms */}
              <span className="font-semibold">Terms: </span>{quotation.terms}
            </div>
          )}
          {settings?.footerNote && (
            <div className="pt-2 text-[13px] italic">{settings.footerNote}</div>
          )}
        </div>

        {/* Bottom bar */}
        <div className="mt-6 flex items-center justify-between bg-[#1a1a1a] text-white px-4 py-2 text-[11px]">
          {/* Text for Company Email */}
          <span>{settings?.email ?? ''}</span>
          {/* Text for Company Phone */}
          <span>{settings?.phone ?? ''}</span>
        </div>
      </div>
    </div>
  )
}
