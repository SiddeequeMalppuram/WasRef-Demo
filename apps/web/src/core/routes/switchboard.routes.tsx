import { Route } from 'react-router-dom'
import {
  SwitchboardEdit,
  UserEdit,
} from '@/features'
import { AdminGroupRoute } from '../components'

/**
 * Switchboard Admin routes - Require authentication
 */
export const switchboardRoutes = (
  <>
    <Route
      path="/dashboard/switchboard-edit"
      element={
        <AdminGroupRoute>
          <SwitchboardEdit />
        </AdminGroupRoute>
      }
    />
    <Route
      path="/dashboard/user-edit"
      element={
        <AdminGroupRoute>
          <UserEdit />
        </AdminGroupRoute>
      }
    />
  </>
)
