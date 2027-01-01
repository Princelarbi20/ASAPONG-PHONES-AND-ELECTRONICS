import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Package, X } from 'lucide-react'
import { cx } from '@/pages/admin/dashboard/ui'
import { resolveImageUrl } from '@/pages/admin/dashboard/formatters'

export const inputClass =
  'min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20'
export const primaryButton =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:cursor-not-allowed disabled:opacity-60'
export const secondaryButton =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:cursor-not-allowed disabled:opacity-60'

export const Field = ({ label, hint, className = '', children }) => (
  <label className={cx('block', className)}>
    <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
    {children}
    {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
  </label>
)

export const ProductImage = ({ src, name, className = '' }) => {
  const [failedSrc, setFailedSrc] = useState(null)
  const url = resolveImageUrl(src)
  return (
    <span className={cx('grid shrink-0 place-items-center overflow-hidden bg-slate-50', className)}>
      {url && failedSrc !== url ? (
        <img src={url} alt={name || 'Product'} loading="lazy" onError={() => setFailedSrc(url)} className="h-full w-full object-contain" />
      ) : (
        <Package className="h-6 w-6 text-slate-400" aria-hidden="true" />
      )}
    </span>
  )
}

export const requestError = (error, fallback) => {
  const details = error.response?.data?.errors?.map((item) => item.message).join(' ')
  return details || error.response?.data?.message || (error.response ? fallback : 'Cannot reach the server. Check your connection and try again.')
}

// A centred dialog, or a side panel with `side`. It is attached to the page's <main>
// so the admin theme colours apply and the page animation cannot shift it.
export const Modal = ({ title, subtitle, onClose, footer, side = false, children }) => {
  const panelRef = useRef(null)
  const closeRef = useRef(onClose)
  useEffect(() => { closeRef.current = onClose }, [onClose])

  useEffect(() => {
    const opener = document.activeElement
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panelRef.current?.focus()
    const onKeyDown = (event) => {
      if (event.key === 'Escape') closeRef.current()
      if (event.key !== 'Tab') return
      const items = [...(panelRef.current?.querySelectorAll('a[href], button, input, select, textarea') ?? [])]
        .filter((item) => !item.disabled && item.offsetParent)
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = overflow
      opener?.focus?.()
    }
  }, [])

  return createPortal(
    <div className={cx('admin-modal-backdrop fixed inset-0 z-50 flex bg-black/40', side ? 'justify-end' : 'items-center justify-center p-4')}>
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cx(
          'admin-modal-panel relative flex w-full flex-col border border-slate-200 bg-white shadow-xl outline-none',
          side ? 'h-dvh max-w-2xl' : 'max-h-[90vh] max-w-2xl rounded-xl'
        )}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 -mt-1 grid h-10 w-10 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 px-5 py-4">{footer}</div>}
      </div>
    </div>,
    document.querySelector('#admin-dashboard main') ?? document.body
  )
}
