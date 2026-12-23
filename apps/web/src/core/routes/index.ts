/**
 * Route modules - Centralized route definitions extracted from AppLayout
 *
 * This module exports all route groups for better organization and maintainability.
 *
 * Route Groups:
 * - publicRoutes: Routes that don't require authentication (e.g., Login)
 * - prodRoutes: Product management routes (require authentication)
 * - bulkProdRoutes: Bulk Product management routes (require authentication)
 * - switchboardRoutes: Switchboard admin routes (require authentication)
 * - comRoutes: Company Resources management routes (require admin role)
 * - workRoutes: Work order management routes (require authentication)
 */

export { publicRoutes } from './public.routes'
export { dashboardRoutes } from './dashboard.routes'
export { prodRoutes } from './Prod.routes'
export { bulkProdRoutes } from './Bulk_Prod.routes'
export { switchboardRoutes } from './switchboard.routes'
export { comRoutes } from './com.routes'
export { workRoutes } from './work.routes'
export { quotationRoutes } from './quotation.routes'
export { totalRoutes } from './total.routes'
export { totalCashRoutes } from './total-cash.routes'
export { opencodeRoutes } from './opencode.routes'
export { expRoutes } from './exp.routes'
export { capRoutes } from './cap.routes'
