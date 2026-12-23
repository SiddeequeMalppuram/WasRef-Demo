//#region web/src/core/routes/total.routes.tsx
/**
 * Total hierarchy routes - Read-only, accessible to all authenticated users
 *
 * Renders the Com_Main daily-summary hierarchy:
 *   Total > Year > Month > Day
 * with all 7 financial column groups (67 numeric columns) in an expandable
 * tree table. No admin guard — totals are read-only and shared with everyone.
 */
//#endregion

import { Route } from 'react-router-dom'
import { TotalPage } from '../../features/Total'

export const totalRoutes = (
  <Route path="total-year" element={<TotalPage />} />
)
