//#region web/src/features/Work/WorkMain/utils/csv.ts
/**
 * CSV export utilities for WorkMain component.
 */
//#endregion

import type { WorkOrderRow } from '../../Work.types'

/**
 * Export work orders to CSV string.
 */
export function exportToCSV(workOrders: WorkOrderRow[]): string {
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

/**
 * Download CSV content as file.
 */
export function downloadCSV(csvContent: string, filename: string): void {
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

/**
 * Format IDD date for CSV export.
 */
function formatIDDDate(idd: number): string {
  const year = Math.floor(idd / 10000)
  const month = Math.floor((idd % 10000) / 100)
  const day = idd % 100
  return `${day.toString().padStart(2, '0')}/${month.toString().padStart(2, '0')}/${year}`
}
