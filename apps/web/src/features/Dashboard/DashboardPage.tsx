//#region apps/web/src/features/Dashboard/DashboardPage.tsx
/**
 * DashboardPage — Main landing dashboard after login.
 *
 * Responsive overview with quick stats and navigation cards.
 * Provides links to the primary hierarchy pages (Total, Total Cash, Expenses, Work).
 * Layout is mobile-first: 1 col → 2 cols (sm) → 3 cols (lg) → 4 cols (xl).
 */
//#endregion

import { Link } from 'react-router-dom'
import { LayoutDashboard, Wallet, TrendingUp, ClipboardList, ShoppingBag, Building2, Package, Sparkles } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { AibPageHeader } from '@/core/AibComponents/AibPageHeader'
import { isNativePlatform } from '@/core/lib/Aib.env'

interface DashboardCard {
  title: string
  description: string
  href: string
  icon: React.ReactNode
  color: string
}

const CARDS: DashboardCard[] = [
  {
    title: 'Total',
    description: 'Hierarchy • 67 columns • Year → Month → Day',
    href: '/total-year',
    icon: <TrendingUp size={20} />,
    color: 'bg-sky-500',
  },
  {
    title: 'Total Cash',
    description: 'Cash hierarchy • 37 columns • Paid view',
    href: '/total-cash',
    icon: <Wallet size={20} />,
    color: 'bg-emerald-500',
  },
  {
    title: 'Expenses',
    description: 'Daily / Employee • Continuous entry',
    href: '/expenses',
    icon: <ClipboardList size={20} />,
    color: 'bg-violet-500',
  },
  {
    title: 'Work Orders',
    description: 'Main + Active • Payments & subs',
    href: '/work-main-orders',
    icon: <Building2 size={20} />,
    color: 'bg-amber-500',
  },
  {
    title: 'Products',
    description: 'Categories & products • Inventory',
    href: '/prod-product-edit',
    icon: <Package size={20} />,
    color: 'bg-rose-500',
  },
  {
    title: 'Bulk Products',
    description: 'Bulk categories & products',
    href: '/bulkprod-product-edit',
    icon: <ShoppingBag size={20} />,
    color: 'bg-indigo-500',
  },
]

export function DashboardPage() {
  // Native Android builds expose the field subset only (WorkOrder + Expenses).
  const cards = isNativePlatform()
    ? CARDS.filter((card) => ['/expenses', '/work-main-orders'].includes(card.href)).map((card) =>
        card.href === '/work-main-orders' ? { ...card, href: '/order-work-order' } : card,
      )
    : CARDS

  return (
    <div className="space-y-4 p-2 sm:p-3 md:p-4 max-w-full overflow-x-hidden">
      <AibPageHeader title="Dashboard" />

      {/* Welcome banner */}
      {/* Card for Detail */}
      <Card className="overflow-hidden">
        <CardContent className="p-4 sm:p-5 md:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
            {/* Icon for Dashboard */}
            <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-xl bg-sky-500 flex items-center justify-center shrink-0">
              <LayoutDashboard size={20} className="text-white sm:h-6 sm:w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-base sm:text-lg font-semibold truncate">Welcome to WasRef</h2>
              <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2">
                CRM / Work-order management • Demo • Local SQLite
              </p>
            </div>
            <div className="hidden sm:flex items-center gap-1 text-xs text-muted-foreground shrink-0">
              <Sparkles size={14} className="text-sky-500" />
              <span>Select a section to continue</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Navigation grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
        {cards.map((card) => (
          /* Card for Dashboard Navigation */
          <Link
            key={card.href}
            to={card.href}
            className="group block h-full"
          >
            {/* Card for Detail */}
            <Card className="h-full hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  {/* Icon for Card */}
                  <div className={`h-9 w-9 sm:h-10 sm:w-10 rounded-lg ${card.color} flex items-center justify-center text-white shrink-0 group-hover:scale-105 transition-transform`}>
                    {card.icon}
                  </div>
                  <CardTitle className="text-sm sm:text-base truncate">{card.title}</CardTitle>
                </div>
                <CardDescription className="text-xs sm:text-sm line-clamp-2 mt-1">
                  {card.description}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <span className="text-xs font-medium text-primary group-hover:underline">Open →</span>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Info row — responsive 1 col on mobile, 2 cols on sm+ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        {/* Card for Quick Tips */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Quick tips</CardTitle>
          </CardHeader>
          <CardContent className="text-xs sm:text-sm text-muted-foreground space-y-1">
            <p>• Use the sidebar (or hamburger on mobile) to navigate.</p>
            <p>• Tables scroll horizontally — swipe or use the scrollbar.</p>
            <p>• <span className="font-medium">Alt+D</span> / <span className="font-medium">Alt+E</span> toggles Expense forms.</p>
          </CardContent>
        </Card>
        {/* Card for System Status */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">System</CardTitle>
          </CardHeader>
          <CardContent className="text-xs sm:text-sm text-muted-foreground">
            <p>Frontend: Vite + React 19 + Ionic • Backend: Hono (Node) • DB: SQLite</p>
            <p className="mt-1">Responsive: mobile drawer + adaptive grids.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
