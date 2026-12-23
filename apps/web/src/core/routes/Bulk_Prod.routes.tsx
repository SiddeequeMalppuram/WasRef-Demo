import { Route } from 'react-router-dom'
import { BulkProdCategoryEdit, BulkProdProductEdit } from '@/features/Bulk_Prod'

/**
 * Product Management routes - Require authentication
 */
export const bulkProdRoutes = (
  <>
    <Route
      path="bulkprod-category-edit"
      element={<BulkProdCategoryEdit />}
    />
    <Route
      path="bulkprod-product-edit"
      element={<BulkProdProductEdit />}
    />
  </>
)
