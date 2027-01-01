import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Loader2, Package, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import axiosInstance from '@/lib/axios'
import { invalidateProductCache } from '@/lib/productApi'
import PaginationControls from '@/component/PaginationControls'
import { CATEGORY_CONFIG } from '@/pages/admin/productFormConfig'
import { Badge, EmptyState, ErrorState } from '@/pages/admin/dashboard/ui'
import { money, number } from '@/pages/admin/dashboard/formatters'
import DealerProductForm from './DealerProductForm'
import { Modal, ProductImage, inputClass, primaryButton, requestError, secondaryButton } from './dealerUi'

const PAGE_SIZE = 12
const STATUS = {
  APPROVED: { label: 'Approved', tone: 'success' },
  PENDING: { label: 'Awaiting approval', tone: 'warning' },
  REJECTED: { label: 'Rejected', tone: 'danger' },
}

const ProductStatus = ({ status }) => {
  const { label, tone } = STATUS[status] ?? STATUS.PENDING
  return <Badge tone={tone}>{label}</Badge>
}

const ProductDetails = ({ product, onClose, onEdit, onChanged }) => {
  const [stock, setStock] = useState(product.stock)
  const [imageIndex, setImageIndex] = useState(0)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const images = product.images ?? []

  const run = async (request) => {
    setBusy(true)
    try {
      const { data } = await request()
      toast.success(data.message)
      onChanged()
    } catch (error) {
      toast.error(requestError(error, 'Could not change the product.'))
      setConfirming(false)
      setBusy(false)
    }
  }

  return (
    <Modal
      title={product.name}
      subtitle={`${product.category} · ${product.brand}`}
      onClose={onClose}
      footer={confirming ? (
        <>
          <p className="mr-auto self-center text-sm font-medium text-slate-700">Delete this product permanently?</p>
          <button type="button" disabled={busy} onClick={() => setConfirming(false)} className={secondaryButton}>Keep it</button>
          <button type="button" disabled={busy} onClick={() => run(() => axiosInstance.delete(`/dealer/products/${product._id}`))} className="inline-flex min-h-10 items-center rounded-lg bg-rose-600 px-4 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-60">
            Yes, delete
          </button>
        </>
      ) : (
        <>
          <button type="button" disabled={busy} onClick={() => setConfirming(true)} className="mr-auto inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-rose-600 hover:bg-rose-50">
            <Trash2 className="h-4 w-4" aria-hidden="true" />Delete
          </button>
          <button type="button" disabled={busy} onClick={onEdit} className={primaryButton}><Pencil className="h-4 w-4" aria-hidden="true" />Edit details</button>
        </>
      )}
    >
      <div className="space-y-5">
        <ProductImage src={images[imageIndex]} name={product.name} className="h-56 w-full rounded-lg border border-slate-200" />
        {images.length > 1 && (
          <div className="flex gap-2 overflow-x-auto p-1">
            {images.map((image, index) => (
              <button key={image} type="button" onClick={() => setImageIndex(index)} aria-label={`Show image ${index + 1}`} aria-pressed={index === imageIndex} className={`shrink-0 rounded-lg ${index === imageIndex ? 'ring-2 ring-indigo-500' : ''}`}>
                <ProductImage src={image} name={product.name} className="h-14 w-14 rounded-lg" />
              </button>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-2xl font-semibold text-slate-900">{money(product.price)}</p>
          <ProductStatus status={product.status} />
        </div>
        {product.status === 'REJECTED' && (
          <p className="text-sm text-slate-600">Customers cannot see this product. Edit it and submit it again for another review.</p>
        )}
        <form
          onSubmit={(event) => { event.preventDefault(); run(() => axiosInstance.patch(`/dealer/products/${product._id}/stock`, { stock: Number(stock) })) }}
          className="flex items-end gap-2"
        >
          <label className="flex-1">
            <span className="mb-1 block text-xs font-medium text-slate-600">Stock (no approval needed)</span>
            <input type="number" required min="0" max="1000000" step="1" value={stock} onChange={(event) => setStock(event.target.value)} className={inputClass} />
          </label>
          <button type="submit" disabled={busy || String(stock) === String(product.stock)} className={secondaryButton}>Update stock</button>
        </form>
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Description</h3>
          <p className="mt-1 whitespace-pre-line break-words text-sm text-slate-600">{product.description}</p>
        </div>
        {product.specifications?.length > 0 && (
          <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200 text-sm">
            {product.specifications.map(({ key, value }) => (
              <div key={key} className="grid grid-cols-3 gap-3 px-3 py-2">
                <dt className="text-slate-500">{key}</dt>
                <dd className="col-span-2 break-words font-medium text-slate-900">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </Modal>
  )
}

const DealerProducts = () => {
  const [searchInput, setSearchInput] = useState('')
  const [query, setQuery] = useState({ page: 1, search: '', category: '', status: '' })
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [selected, setSelected] = useState(null)
  const [form, setForm] = useState(null) // null | { product? }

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
        const { data } = await axiosInstance.get('/dealer/products', { params, signal: controller.signal })
        // Deleting the last item of the last page leaves that page empty.
        if (!data.products.length && query.page > 1) setQuery((current) => ({ ...current, page: Math.max(1, data.pagination.totalPages) }))
        setResult(data)
      } catch (err) {
        if (!controller.signal.aborted) setError(requestError(err, 'Could not load your products.'))
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    load()
    return () => controller.abort()
  }, [query, reloadKey])

  const setFilter = (name) => (event) => setQuery((current) => ({ ...current, [name]: event.target.value, page: 1 }))
  const handleChanged = () => {
    setSelected(null)
    setForm(null)
    invalidateProductCache()
    setReloadKey((key) => key + 1)
  }
  const products = result?.products ?? []
  const filtered = Boolean(query.search || query.category || query.status)

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">My products</h2>
          <p className="mt-1 text-sm text-slate-500">Customers see a product once an admin approves it.</p>
        </div>
        <button type="button" onClick={() => setForm({})} className={primaryButton}><Plus className="h-4 w-4" aria-hidden="true" />Add product</button>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <label className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input type="search" maxLength={100} value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search by name or brand…" aria-label="Search my products" className={`${inputClass} pl-9`} />
        </label>
        <select value={query.category} onChange={setFilter('category')} aria-label="Filter by category" className={inputClass}>
          <option value="">All categories</option>
          {Object.keys(CATEGORY_CONFIG).map((value) => <option key={value}>{value}</option>)}
        </select>
        <select value={query.status} onChange={setFilter('status')} aria-label="Filter by approval" className={inputClass}>
          <option value="">All statuses</option>
          {Object.entries(STATUS).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>

      {error ? (
        <ErrorState compact message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : !result ? (
        <div className="flex justify-center py-12" role="status" aria-label="Loading products"><Loader2 className="h-8 w-8 animate-spin text-indigo-600" /></div>
      ) : (
        <div className={loading ? 'space-y-6 opacity-60' : 'space-y-6'} aria-busy={loading}>
          {products.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
              <EmptyState icon={Package} title={filtered ? 'No products match' : 'No products yet'} message={filtered ? 'Try another search or filter.' : 'Add your first product to start selling.'} />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {products.map((product) => (
                <button key={product._id} type="button" onClick={() => setSelected(product)} className="admin-card-motion flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-left shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400">
                  <ProductImage src={product.images?.[0]} name={product.name} className="h-40 w-full border-b border-slate-200" />
                  <span className="flex w-full flex-1 flex-col gap-2 p-4">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-medium text-slate-500">{product.brand}</span>
                      <ProductStatus status={product.status} />
                    </span>
                    <span className="line-clamp-2 text-sm font-semibold text-slate-900">{product.name}</span>
                    <span className="mt-auto flex items-center justify-between gap-2 pt-1">
                      <span className="text-sm font-semibold text-slate-900">{money(product.price)}</span>
                      <Badge tone={product.stock > 5 ? 'neutral' : product.stock > 0 ? 'warning' : 'danger'}>
                        {product.stock > 0 ? `${number(product.stock)} in stock` : 'Out of stock'}
                      </Badge>
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <PaginationControls page={query.page} limit={PAGE_SIZE} total={result.pagination.total} totalPages={result.pagination.totalPages} onPageChange={(page) => setQuery((current) => ({ ...current, page }))} loading={loading} />
          </div>
        </div>
      )}

      {selected && <ProductDetails product={selected} onClose={() => setSelected(null)} onEdit={() => { setForm({ product: selected }); setSelected(null) }} onChanged={handleChanged} />}
      {form && <DealerProductForm product={form.product} onClose={() => setForm(null)} onSaved={handleChanged} />}
    </div>
  )
}

export default DealerProducts
