import { Route } from 'react-router-dom'
import { ProductEdit, ProdCategoryEdit } from '@/features/Prod'

/**
 * Product Management routes - Require authentication
 */
export const prodRoutes = (
  <>
    <Route
      path="prod-category-edit"
      element={<ProdCategoryEdit />}
    />
    <Route
      path="prod-product-edit"
      element={<ProductEdit />}
    />
  </>
)
