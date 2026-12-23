// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------
import { Children, Fragment, cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react'
import { Route, type RouteProps } from 'react-router-dom'
import { IonicRouteFrame } from './IonicRouteFrame'

// -------------------------------------------------------------------------------
// -- withIonicRoutePages --------------------------------------------------------
// -------------------------------------------------------------------------------
/**
 * Wraps route elements with the shared Ionic page frame.
 *
 * Hierarchy:
 *   Route tree
 *     ├─ Non-element child  → preserved
 *     ├─ Fragment           → recurse into fragment children
 *     ├─ Non-route element  → preserved
 *     ├─ Route without element → preserved
 *     └─ Route with element → wrapped in IonicRouteFrame
 */
export function withIonicRoutePages(routes: ReactNode): ReactNode {
  // -----------------------------------------------------------------------------
  // -- Route collection ----------------------------------------------------------
  // -----------------------------------------------------------------------------
  const result: ReactNode[] = []

  // -----------------------------------------------------------------------------
  // -- Route traversal -----------------------------------------------------------
  // -----------------------------------------------------------------------------
  Children.forEach(routes, (child) => {
    if (!isValidElement(child)) {
      result.push(child)
      return
    }

    // Fragments recurse so nested route elements receive the same frame.
    if (child.type === Fragment) {
      const fragment = child as ReactElement<{ children?: ReactNode }>
      result.push(withIonicRoutePages(fragment.props.children))
      return
    }

    // Preserve elements that are not React Router Route elements.
    if (child.type !== Route) {
      result.push(child)
      return
    }

    const route = child as ReactElement<RouteProps>
    // Preserve routes that intentionally do not render an element.
    if (!route.props.element) {
      result.push(route)
      return
    }

    result.push(
      cloneElement(route, {
        element: <IonicRouteFrame>{route.props.element}</IonicRouteFrame>,
      }),
    )
  })

  return result
}
