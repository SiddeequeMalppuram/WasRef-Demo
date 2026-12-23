//#region web/src/core/routes/total-cash.routes.tsx
/**
 * Total Cash hierarchy routes - Read-only, accessible to all authenticated users
 *
 * Renders the Com_MainCash daily-summary hierarchy:
 *   Total Cash > Year > Month > Day
 * with all 7 financial column groups (37 numeric columns) in an expandable
 * tree table. No admin guard — totals are read-only and shared with everyone.
 */
//#endregion

import { Route } from 'react-router-dom'
import { TotalCashPage } from '../../features/Total_Cash'

export const totalCashRoutes = (
  <Route path="total-cash" element={<TotalCashPage />} />
)
