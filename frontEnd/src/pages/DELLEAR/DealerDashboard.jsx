import React from 'react'
import { Link } from 'react-router-dom'
import { Package, Receipt, RefreshCw, ShoppingBag, Wallet } from 'lucide-react'
import { DashboardSkeleton, RangeSelector } from '@/pages/admin/dashboard/AdminDashboard'
import RevenueChart from '@/pages/admin/dashboard/RevenueChart'
import OrderStatusChart from '@/pages/admin/dashboard/OrderStatusChart'
import RecentOrdersTable from '@/pages/admin/dashboard/RecentOrdersTable'
import { InventoryCard, LowStockCard, TopSellingCard } from '@/pages/admin/dashboard/ProductPanels'
import { ErrorState, StatCard, cx } from '@/pages/admin/dashboard/ui'
import useDashboardStats from '@/pages/admin/dashboard/useDashboardStats'
import { formatDay, formatTime, money, number } from '@/pages/admin/dashboard/formatters'

const cardLink = 'block rounded-xl transition-shadow hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400'

const DealerDashboard = () => {
  const { days, setDays, data, loading, error, updatedAt, refetch } = useDashboardStats(30, '/dealer/dashboard-stats')
  const stats = data?.stats
  const range = data?.range
  const activeDays = range?.days ?? days
  const waiting = stats?.products.byStatus?.PENDING || 0

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">Shop overview</h2>
          <p className="mt-1 text-sm text-slate-500">
            {range ? `Last ${activeDays} days · ${formatDay(range.from)} – ${formatDay(range.to)}` : 'Loading shop statistics…'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <RangeSelector value={days} onChange={setDays} />
          <button
            type="button"
            onClick={refetch}
            disabled={loading}
            aria-label="Refresh dashboard"
            title={updatedAt ? `Updated ${formatTime(updatedAt)}` : 'Refresh'}
            className="grid h-11 w-11 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:opacity-60"
          >
            <RefreshCw className={cx('h-4 w-4', loading && 'animate-spin')} aria-hidden="true" />
          </button>
        </div>
      </div>

      {!stats && error ? (
        <ErrorState message={error} onRetry={refetch} />
      ) : !stats ? (
        <DashboardSkeleton />
      ) : (
        <>
          {error && <ErrorState compact message={`${error} Showing the last loaded data.`} onRetry={refetch} />}
          <div className={cx('space-y-6 transition-opacity duration-200', loading && 'opacity-60')} aria-busy={loading}>
            <div className="admin-stagger grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard label="My revenue" value={money(stats.summary.totalRevenue)} icon={Wallet} hint={`${number(stats.summary.paidOrders)} paid orders`} />
              <Link to="/dealer/orders" aria-label="View my orders" className={cardLink}>
                <StatCard
                  label="Orders"
                  value={number(stats.summary.totalOrders)}
                  icon={ShoppingBag}
                  hint={`${number(stats.summary.pendingOrders)} pending`}
                  hintTone={stats.summary.pendingOrders > 0 ? 'warning' : 'muted'}
                  className="h-full hover:border-indigo-200"
                />
              </Link>
              <Link to="/dealer/products" aria-label="View my products" className={cardLink}>
                <StatCard
                  label="Products"
                  value={number(stats.products.total)}
                  icon={Package}
                  hint={`${number(stats.products.byStatus?.APPROVED)} approved · ${number(waiting)} awaiting approval`}
                  hintTone={waiting > 0 ? 'warning' : 'muted'}
                  className="h-full hover:border-indigo-200"
                />
              </Link>
              <StatCard label="Average order value" value={money(stats.summary.averageOrderValue)} icon={Receipt} hint="Your items only" />
            </div>

            <div className="admin-stagger grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <RevenueChart revenue={stats.revenue} days={activeDays} />
              </div>
              <OrderStatusChart byStatus={stats.orders.byStatus} byPaymentStatus={stats.orders.byPaymentStatus} />
            </div>

            <div className="admin-stagger grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
              <TopSellingCard items={stats.products.topSelling} />
              <LowStockCard products={stats.products} />
              <div className="md:col-span-2 xl:col-span-1">
                <InventoryCard products={stats.products} />
              </div>
            </div>

            <RecentOrdersTable orders={stats.orders.recent} />
          </div>
        </>
      )}
    </div>
  )
}

export default DealerDashboard
