import { Route } from 'react-router-dom'
import { AdminGroupRoute } from '../components'
import { ResourcesEdit } from '../../features/Com/Resources'
import { CustomerEdit } from '../../features/Com/Customer'
import { SupplierEdit } from '@/features/Com/Supplier'

/**
 * Company Resources Admin routes - Require admin role
 */
export const comRoutes = (
  <>
    <Route
      path="dashboard/resources-edit"
      element={
        <AdminGroupRoute>
          <ResourcesEdit />
        </AdminGroupRoute>
      }
    />
    <Route
      path="customer-edit"
      element={
          <CustomerEdit />
      }
    />
    <Route
      path="supplier-edit"
      element={
          <SupplierEdit />
      }
    />
  </>
)
