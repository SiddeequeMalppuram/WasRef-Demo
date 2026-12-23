//#region web/src/features/Work/WorkOrder/Lap/LapWorkOrder.csv.ts
/**
 * CSV export utilities for LapWorkOrder component.
 *
 * Sections:
 *   Imports              → WorkWorkRow type
 *   lapWorkOrderExportToCSV   → builds the CSV string from the filtered rows
 *   lapWorkOrderDownloadCSV   → hands the string to the browser as a file download
 *   Helpers              → formatIDDDate (YYYYMMDD → DD/MM/YYYY)
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import type { WorkWorkRow } from '../../Work.types'

// -------------------------------------------------------------------------------
// -- lapWorkOrderExportToCSV ----------------------------------------------------
// -------------------------------------------------------------------------------

export function lapWorkOrderExportToCSV(workOrders: WorkWorkRow[]): string {
  // Headers match table columns
  const headers = [
    'ID',
    'IDD',
    'Date',
    'Customer',
    'Status',
    'Director',
    'Executor',
    'TAM',
    'Paid',
    'Credit',
    'Profit',
  ]

  // Build CSV rows from work orders
  const rows = workOrders.map((order) => [
    order.idWork,
    order.idd,
    formatIDDDate(order.idd),
    order.idCustomer,
    order.idStatus,
    order.idDirector,
    order.idExecutor,
    order.tam.toString(),
    order.paid.toString(),
    (order.tam - order.paid).toString(),
    order.profit.toString(),
  ])

  const csvContent = [
    headers.join(','),
    ...rows.map((row) => row.join(',')),
  ].join('\n')

  return csvContent
}

// -------------------------------------------------------------------------------
// -- lapWorkOrderDownloadCSV ----------------------------------------------------
// -------------------------------------------------------------------------------

// Trigger browser download
export function lapWorkOrderDownloadCSV(csvContent: string, filename: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  link.setAttribute('href', url)
  link.setAttribute('download', filename)
  link.style.visibility = 'hidden'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

// -------------------------------------------------------------------------------
// -- Helpers: date formatting ---------------------------------------------------
// -------------------------------------------------------------------------------

// Convert IDD number to DD/MM/YYYY
function formatIDDDate(idd: number): string {
  const year = Math.floor(idd / 10000)
  const month = Math.floor((idd % 10000) / 100)
  const day = idd % 100
  return `${day.toString().padStart(2, '0')}/${month.toString().padStart(2, '0')}/${year}`
}
