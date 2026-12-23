//#region web/src/core/routes/work.routes.tsx
/**
 * Work feature routes
 *
 * This file defines all routes related to the Work feature.
 */
//#endregion

import { Route } from 'react-router-dom'
import { WorkLookupEdit } from '@/features/Work/WorkLookups/WorkLookupsEdit'
import { MainWorkOrderPage } from '@/features/Work'
import { OrderWorkOrderPage } from '@/features/Work'

/**
 * Work feature routes
 */
export const workRoutes = (
  <>
    <Route
      path="work-lookup-edit"
      element={
          <WorkLookupEdit />
      }
    />
    <Route
      path="work-main-orders"
      element={
          <MainWorkOrderPage />
      }
    />
   <Route
      path="order-work-order"
      element={
          <OrderWorkOrderPage />
      }
    />

  </>
)
