//#region web/src/core/routes/quotation.routes.tsx
/**
 * Quotation feature routes
 *
 * - /quotation            → list, history, create/edit
 * - /quotation/view/:id   → read-only A4 preview (no auto-print)
 * - /quotation/print/:id  → print-ready A4 document (auto-opens print dialog)
 */
//#endregion

import { Route } from 'react-router-dom'
import { QuotationPage, QuotationPrint } from '@/features/Quotation'
import { ProtectedRoute } from '../components'

export const quotationRoutes = (
  <>
    <Route
      path="quotation"
      element={
        <ProtectedRoute>
          <QuotationPage />
        </ProtectedRoute>
      }
    />
    <Route
      path="quotation/view/:id"
      element={
        <ProtectedRoute>
          <QuotationPrint autoPrint={false} />
        </ProtectedRoute>
      }
    />
    <Route
      path="quotation/print/:id"
      element={
        <ProtectedRoute>
          <QuotationPrint />
        </ProtectedRoute>
      }
    />
  </>
)
