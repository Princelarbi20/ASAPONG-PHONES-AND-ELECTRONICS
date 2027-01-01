import React, { useEffect, useState } from 'react'
import { Loader2, Search, ShoppingBag } from 'lucide-react'
import axiosInstance from '@/lib/axios'
import PaginationControls from '@/component/PaginationControls'
import { EmptyState, ErrorState, StatusBadge } from '@/pages/admin/dashboard/ui'
import { ORDER_STATUSES, formatDateTime, humanize, money, number } from '@/pages/admin/dashboard/formatters'
import { Modal, ProductImage, inputClass, requestError } from './dealerUi'

const PAGE_SIZE = 20
const PAYMENT_STATUSES = ['PENDING', 'PAID', 'FAILED', 'ABANDONED', 'REVERSED']
const PAYMENT_METHODS = { COD: 'Cash on delivery', ONLINE: 'Online payment' }
const unitsIn = (order) => order.items.reduce((total, item) => total + item.quantity, 0)

const Detail = ({ label, children }) => (
  <div>
    <dt className="text-xs text-slate-500">{label}</dt>
    <dd className="mt-1 text-sm font-medium text-slate-900">{children || 'Not available'}</dd>
  </div>
)

const OrderDetails = ({ order, onClose }) => (
  <Modal title={`Order #${order.orderNumber ?? order._id.slice(-6)}`} subtitle={`Placed ${formatDateTime(order.createdAt)}`} onClose={onClose}>
    <dl className="grid grid-cols-2 gap-4">
      <Detail label="Customer">{order.customerName}</Detail>
      <Detail label="Delivery area">{[order.city, order.region].filter(Boolean).join(', ')}</Detail>
      <Detail label="Order status"><StatusBadge status={order.status} /></Detail>
      <Detail label="Payment"><StatusBadge status={order.paymentStatus} /></Detail>
      <Detail label="Payment method">{PAYMENT_METHODS[order.paymentMethod]}</Detail>
      <Detail label="Last updated">{formatDateTime(order.updatedAt)}</Detail>
    </dl>
    <h3 className="mt-6 text-sm font-semibold text-slate-900">Your items</h3>
    <ul className="mt-2 divide-y divide-slate-100 border-y border-slate-200">
      {order.items.map((item, index) => (
        <li key={`${item.productId}-${index}`} className="flex items-center gap-3 py-3">
          <ProductImage src={item.image} name={item.name} className="h-12 w-12 rounded-lg border border-slate-200" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-900">{item.name}</p>
            <p className="text-xs text-slate-500">{number(item.quantity)} × {money(item.price)}</p>
          </div>
          <p className="text-sm font-semibold text-slate-900">{money(item.price * item.quantity)}</p>
        </li>
      ))}
    </ul>
    <p className="mt-4 flex justify-between text-base font-semibold text-slate-900"><span>Your total</span><span>{money(order.dealerTotal)}</span></p>
    <p className="mt-4 text-xs text-slate-500">The store team updates the order status and handles delivery.</p>
  </Modal>
)

const DealerOrders = () => {
  const [searchInput, setSearchInput] = useState('')
  const [query, setQuery] = useState({ page: 1, search: '', status: '', paymentStatus: '' })
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const search = searchInput.trim()
      setQuery((current) => (current.search === search ? current : { ...current, search, page: 1 }))
    }, 250)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    const controller = new AbortController()
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const params = Object.fromEntries(Object.entries({ ...query, limit: PAGE_SIZE }).filter(([, value]) => value))
        const { data } = await axiosInstance.get('/dealer/orders', { params, signal: controller.signal })
        setResult(data)
      } catch (err) {
        if (!controller.signal.aborted) setError(requestError(err, 'Could not load your orders.'))
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    load()
    return () => controller.abort()
  }, [query, reloadKey])

  const setFilter = (name) => (event) => setQuery((current) => ({ ...current, [name]: event.target.value, page: 1 }))
  const orders = result?.orders ?? []

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">Orders</h2>
        <p className="mt-1 text-sm text-slate-500">Orders that include your products. Totals count your items only.</p>
      </div>

      {error && <ErrorState compact message={error} onRetry={() => setReloadKey((key) => key + 1)} />}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="grid grid-cols-1 gap-3 border-b border-slate-200 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input type="search" maxLength={100} value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search order number or product…" aria-label="Search orders" className={`${inputClass} pl-9`} />
          </label>
          <select value={query.status} onChange={setFilter('status')} aria-label="Filter order status" className={inputClass}>
            <option value="">All order statuses</option>
            {ORDER_STATUSES.map((value) => <option key={value} value={value}>{humanize(value)}</option>)}
          </select>
          <select value={query.paymentStatus} onChange={setFilter('paymentStatus')} aria-label="Filter payment status" className={inputClass}>
            <option value="">All payment statuses</option>
            {PAYMENT_STATUSES.map((value) => <option key={value} value={value}>{humanize(value)}</option>)}
          </select>
        </div>

        {!result ? (
          !error && <div className="flex justify-center py-12" role="status" aria-label="Loading orders"><Loader2 className="h-8 w-8 animate-spin text-indigo-600" /></div>
        ) : orders.length === 0 ? (
          <EmptyState icon={ShoppingBag} title="No orders found" message={query.search || query.status || query.paymentStatus ? 'Try another search or filter.' : 'Orders for your products will appear here.'} />
        ) : (
          <div className={loading ? 'overflow-x-auto opacity-60' : 'overflow-x-auto'} aria-busy={loading}>
            <table className="admin-animated-table w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  {['Order', 'Customer', 'Units', 'Your total', 'Payment', 'Status', 'Date'].map((header) => <th key={header} scope="col" className="whitespace-nowrap px-5 py-3 font-medium">{header}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((order) => (
                  <tr key={order._id} onClick={() => setSelected(order)} className="cursor-pointer hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <button type="button" className="font-medium text-indigo-600 hover:underline">#{order.orderNumber ?? order._id.slice(-6)}</button>
                    </td>
                    <td className="max-w-48 truncate px-5 py-3 text-slate-700">{order.customerName || 'Customer'}</td>
                    <td className="px-5 py-3 text-slate-700">{number(unitsIn(order))}</td>
                    <td className="whitespace-nowrap px-5 py-3 font-medium text-slate-900">{money(order.dealerTotal)}</td>
                    <td className="px-5 py-3"><StatusBadge status={order.paymentStatus} /></td>
                    <td className="px-5 py-3"><StatusBadge status={order.status} /></td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-500">{formatDateTime(order.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {result && <PaginationControls page={query.page} limit={PAGE_SIZE} total={result.pagination.total} totalPages={result.pagination.totalPages} onPageChange={(page) => setQuery((current) => ({ ...current, page }))} loading={loading} />}
      </div>

      {selected && <OrderDetails order={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}

export default DealerOrders
