//#region apps/web/src/features/Exp/TabExp/TabExpDaily/TabExpDailyList.tsx
/**
 * TabExpDailyList — previous-record cards for the working IDD (the list region of
 * TabExpDailyModel).
 *
 * One card per Exp_Daily master: #ID badge + Supplier name + Category badge, then a
 * 4-column summary (Amt | Disc | Total | Bal). Tap → edit (onEdit). Shows the loading
 * spinner while the day's records load and the empty hint when there are none.
 *
 * Hierarchy:
 *   List root
 *     ├─ Loading      → spinner card (while the day's records load)
 *     ├─ Empty        → "No daily expenses for this date." hint
 *     └─ Record card  → #ID badge + Supplier name + Category badge
 *                       + summary row (Amt | Disc | Total | Bal) — tap → edit
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { formatDecimal } from '@/core/lib/Aib.utils'
import type { ExpDailyDetailDTO } from '../../Exp.types'

// -------------------------------------------------------------------------------
// -- Props ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface TabExpDailyListProps {
  /** Exp_Daily masters for the working IDD (from getExpDailyByDay). */
  records: ExpDailyDetailDTO[]
  /** True while the day's records are loading. */
  loading: boolean
  /** Record id currently open for edit — its card gets the ring highlight. */
  editId: number | null
  /** Tap handler — opens the record in TabExpDailyForm. */
  onEdit: (record: ExpDailyDetailDTO) => void
}

// -------------------------------------------------------------------------------
// -- TabExpDailyList ------------------------------------------------------------
// -------------------------------------------------------------------------------

export function TabExpDailyList({ records, loading, editId, onEdit }: TabExpDailyListProps) {
  // -----------------------------------------------------------------------------
  // -- Render --------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  if (loading) {
    return (
      /* Card for  Loading */
      <div className="flex items-center justify-center py-6">
        {/* Spinner for  Loading */}
        <div className="h-6 w-6 animate-spin rounded-full border-4 border-sky-600 border-t-transparent" />
      </div>
    )
  }

  return (
    /* Card for  Previous records */
    <div className="mt-0 p-0 space-y-2">
      {/* ======================================================================== */}
      {/* Records — empty hint or one card per Exp_Daily master (tap → edit)       */}
      {/* ======================================================================== */}
      {records.length === 0 ? (
        /* Card for  Empty */
        <div className="py-6 text-center text-sm text-gray-500">No daily expenses for this date.</div>
      ) : (
        records.map((rec) => (
          /* Card for  Daily Expense record (tap → edit; sky accent edge like the Work sub card) */
          <button
            key={rec.idDaily}
            type="button"
            onClick={() => onEdit(rec)}
            aria-label={`Edit daily expense #${rec.idDaily}`}
            className={`w-full rounded-xl border border-sky-200 border-l-4 border-l-sky-500 bg-white shadow-sm overflow-hidden text-left transition-colors active:bg-sky-50 ${
              editId === rec.idDaily ? 'ring-2 ring-sky-200' : ''
            }`}
          >
            {/* Card for  Tap body (min 44px touch target) */}
            <div className="min-h-[44px] px-2 py-2">
              {/* Card for  Record title row */}
              <div className="flex items-center gap-2 min-w-0">
                {/* Badge for  Record ID */}
                <span
                  className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold tabular-nums text-slate-600 ring-1 ring-slate-200"
                >
                  #{rec.idDaily}
                </span>
                {/* Label for  Supplier name */}
                <span className="min-w-0 truncate text-[13px] font-semibold text-slate-900">
                  {rec.supplierName || `Supplier #${rec.idSupplier}`}
                </span>
                {/* Badge for  Category */}
                {rec.categoryName ? (
                  <span
                    className="shrink-0 truncate max-w-[40%] rounded-full border border-sky-200 bg-sky-100 px-2 py-0.5 text-xs font-bold text-sky-700"
                  >
                    {rec.categoryName}
                  </span>
                ) : null}
              </div>
              {/* Label for  Record summary */}
              <div className="mt-1 grid grid-cols-4 gap-1 text-center text-[11px] tabular-nums">
                {/* Label for  Amt */}
                <span>
                  <span className="font-bold text-sky-600">Amt </span>
                  <span className="font-bold text-gray-900">{formatDecimal(rec.amount)}</span>
                </span>
                {/* Label for  Disc */}
                <span>
                  <span className="font-bold text-sky-600">Disc </span>
                  <span className="font-bold text-gray-900">{formatDecimal(rec.discount)}</span>
                </span>
                {/* Label for  Total */}
                <span>
                  <span className="font-bold text-sky-600">Total </span>
                  <span className="font-bold text-gray-900">{formatDecimal(rec.total)}</span>
                </span>
                {/* Label for  Bal */}
                <span>
                  <span className="font-bold text-sky-600">Bal </span>
                  <span className="font-bold text-gray-900">{formatDecimal(rec.balance)}</span>
                </span>
              </div>
            </div>
          </button>
        ))
      )}
    </div>
  )
}
