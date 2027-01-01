import React, { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { ImagePlus, Loader2, X } from 'lucide-react'
import axiosInstance from '@/lib/axios'
import { toSpecificationsArray } from '@/pages/admin/homeCategoryConfig'
import { ACCESSORY_SPECIFIC, CATEGORY_CONFIG, getSpecOptions } from '@/pages/admin/productFormConfig'
import { Field, Modal, ProductImage, inputClass, primaryButton, requestError, secondaryButton } from './dealerUi'

const MAX_IMAGES = 16
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const CATEGORIES = Object.keys(CATEGORY_CONFIG)

const specFieldsFor = (category, brand) =>
  (category === 'Accessories' ? ACCESSORY_SPECIFIC[brand] : CATEGORY_CONFIG[category]?.fields) || []

const withCurrent = (options, current) => (current && !options.includes(current) ? [current, ...options] : options)

const DealerProductForm = ({ product, onClose, onSaved }) => {
  const [form, setForm] = useState(() => ({
    name: product?.name ?? '',
    description: product?.description ?? '',
    price: product?.price ?? '',
    stock: product?.stock ?? '',
    category: product?.category ?? CATEGORIES[0],
    brand: product?.brand ?? CATEGORY_CONFIG[CATEGORIES[0]].brands[0],
  }))
  const [specs, setSpecs] = useState(() => Object.fromEntries((product?.specifications ?? []).map(({ key, value }) => [key, value])))
  const [keptImages, setKeptImages] = useState(product?.images ?? [])
  const [files, setFiles] = useState([])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const previews = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files])
  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews])

  // Saved specifications stay editable even when they are not in the standard list.
  const specFields = [...new Set([...specFieldsFor(form.category, form.brand), ...Object.keys(specs)])]
  const close = () => { if (!saving) onClose() }

  const handleChange = ({ target: { name, value } }) => {
    if (name === 'category') {
      setForm((current) => ({ ...current, category: value, brand: CATEGORY_CONFIG[value]?.brands[0] ?? '' }))
      setSpecs({})
      return
    }
    setForm((current) => ({ ...current, [name]: value }))
    // For accessories the "brand" is the kind of accessory, which decides the fields.
    if (name === 'brand' && form.category === 'Accessories') setSpecs({})
  }

  const handleFiles = (event) => {
    const next = [...files, ...event.target.files]
    event.target.value = ''
    if (next.some((file) => !IMAGE_TYPES.includes(file.type) || file.size > 5 * 1024 * 1024)) {
      setError('Use JPEG, PNG or WebP images of 5 MB or less.')
      return
    }
    if (keptImages.length + next.length > MAX_IMAGES) {
      setError(`A product can have at most ${MAX_IMAGES} images.`)
      return
    }
    setError('')
    setFiles(next)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!keptImages.length && !files.length) {
      setError('Add at least one product image.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const body = new FormData()
      Object.entries(form).forEach(([key, value]) => body.append(key, String(value).trim()))
      body.append('specifications', JSON.stringify(toSpecificationsArray(specs)))
      if (product) body.append('existingImages', JSON.stringify(keptImages))
      files.forEach((file) => body.append('images', file))
      const { data } = await axiosInstance({
        method: product ? 'put' : 'post',
        url: product ? `/dealer/products/${product._id}` : '/dealer/products',
        data: body,
        timeout: 120_000, // photos can be slow to upload on a phone connection
      })
      toast.success(data.message)
      onSaved()
    } catch (err) {
      setError(requestError(err, 'Could not save the product.'))
      setSaving(false)
    }
  }

  const removeButton = (label, onClick) => (
    <button type="button" onClick={onClick} aria-label={label} className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80">
      <X className="h-4 w-4" />
    </button>
  )

  return (
    <Modal
      side
      title={product ? 'Edit product' : 'Add product'}
      subtitle={product ? 'Saving sends the product back to an admin for approval.' : 'An admin approves new products before customers see them.'}
      onClose={close}
      footer={
        <>
          <button type="button" onClick={close} disabled={saving} className={secondaryButton}>Cancel</button>
          <button type="submit" form="dealer-product-form" disabled={saving} className={primaryButton}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {saving ? 'Saving…' : 'Submit for approval'}
          </button>
        </>
      }
    >
      <form id="dealer-product-form" onSubmit={handleSubmit} className="space-y-6">
        {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700">{error}</p>}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Product name" className="sm:col-span-2">
            <input name="name" required maxLength={120} value={form.name} onChange={handleChange} placeholder="e.g. Samsung Galaxy S25 Ultra" className={inputClass} />
          </Field>
          <Field label="Category">
            <select name="category" value={form.category} onChange={handleChange} className={inputClass}>
              {withCurrent(CATEGORIES, form.category).map((value) => <option key={value}>{value}</option>)}
            </select>
          </Field>
          <Field label={form.category === 'Accessories' ? 'Accessory type' : 'Brand'}>
            <select name="brand" required value={form.brand} onChange={handleChange} className={inputClass}>
              {withCurrent(CATEGORY_CONFIG[form.category]?.brands ?? [], form.brand).map((value) => <option key={value}>{value}</option>)}
            </select>
          </Field>
          <Field label="Price (GH₵)">
            <input type="number" name="price" required min="0" max="100000000" step="1" value={form.price} onChange={handleChange} className={inputClass} />
          </Field>
          <Field label="Stock quantity">
            <input type="number" name="stock" required min="0" max="1000000" step="1" value={form.stock} onChange={handleChange} className={inputClass} />
          </Field>
          <Field label="Description" className="sm:col-span-2">
            <textarea name="description" required rows={4} maxLength={5000} value={form.description} onChange={handleChange} className={inputClass} />
          </Field>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-slate-900">Images</h3>
          <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-5">
            {keptImages.map((image) => (
              <div key={image} className="relative">
                <ProductImage src={image} name={form.name} className="aspect-square w-full rounded-lg border border-slate-200" />
                {removeButton('Remove image', () => setKeptImages((current) => current.filter((item) => item !== image)))}
              </div>
            ))}
            {previews.map((url, index) => (
              <div key={url} className="relative">
                <img src={url} alt={`New upload ${index + 1}`} className="aspect-square w-full rounded-lg border border-slate-200 object-contain" />
                {removeButton('Remove new image', () => setFiles((current) => current.filter((_, position) => position !== index)))}
              </div>
            ))}
            <label className="grid aspect-square cursor-pointer place-items-center rounded-lg border-2 border-dashed border-slate-200 text-slate-500 hover:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-400">
              <span className="flex flex-col items-center gap-1 text-xs font-medium"><ImagePlus className="h-5 w-5" aria-hidden="true" />Add images</span>
              <input type="file" accept={IMAGE_TYPES.join(',')} multiple onChange={handleFiles} className="sr-only" />
            </label>
          </div>
          <p className="mt-2 text-xs text-slate-500">JPEG, PNG or WebP, up to 5 MB each. The first image is the main one.</p>
        </div>

        {specFields.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Specifications</h3>
            <p className="text-xs text-slate-500">Optional. Blank fields are not shown to customers.</p>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {specFields.map((field) => (
                <Field key={field} label={field}>
                  <input
                    list={`dealer-spec-${field}`}
                    maxLength={1000}
                    value={specs[field] ?? ''}
                    onChange={(event) => setSpecs((current) => ({ ...current, [field]: event.target.value }))}
                    className={inputClass}
                  />
                  <datalist id={`dealer-spec-${field}`}>
                    {getSpecOptions(form.category, field).map((option) => <option key={option} value={option} />)}
                  </datalist>
                </Field>
              ))}
            </div>
          </div>
        )}
      </form>
    </Modal>
  )
}

export default DealerProductForm
