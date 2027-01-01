import React, { useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { FileText, Loader2 } from 'lucide-react'
import axiosInstance from '@/lib/axios'
import { authAction } from '@/redux/store'
import { Card, ErrorState, StatusBadge } from '@/pages/admin/dashboard/ui'
import { Field, inputClass, primaryButton, requestError } from './dealerUi'

const FormError = ({ children }) =>
  children ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700">{children}</p> : null

const ProfileForm = ({ profile, onSaved }) => {
  const [form, setForm] = useState({ number: profile.number, category: profile.category, description: profile.description })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const handleChange = ({ target: { name, value } }) => setForm((current) => ({ ...current, [name]: value }))

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const { data } = await axiosInstance.put('/dealer/profile', form)
      onSaved(data.profile)
      toast.success(data.message)
    } catch (err) {
      setError(requestError(err, 'Could not save your shop details.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <FormError>{error}</FormError>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Shop name"><input value={profile.shopName} disabled className={`${inputClass} opacity-70`} /></Field>
        <Field label="Email"><input value={profile.email} disabled className={`${inputClass} opacity-70`} /></Field>
        <Field label="Phone number"><input type="tel" name="number" required maxLength={20} value={form.number} onChange={handleChange} className={inputClass} /></Field>
        <Field label="What you sell"><input name="category" required maxLength={100} value={form.category} onChange={handleChange} className={inputClass} /></Field>
        <Field label="About your shop" className="sm:col-span-2"><textarea name="description" required rows={5} maxLength={5000} value={form.description} onChange={handleChange} className={inputClass} /></Field>
      </div>
      <p className="text-xs text-slate-500">Your shop name and email were checked when you were approved. Contact the store to change them.</p>
      <button type="submit" disabled={saving} className={primaryButton}>{saving ? 'Saving…' : 'Save changes'}</button>
    </form>
  )
}

const EMPTY_PASSWORDS = { currentPassword: '', newPassword: '', confirmPassword: '' }

const PasswordForm = () => {
  const [form, setForm] = useState(EMPTY_PASSWORDS)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const handleChange = ({ target: { name, value } }) => setForm((current) => ({ ...current, [name]: value }))

  const handleSubmit = async (event) => {
    event.preventDefault()
    const { currentPassword, newPassword, confirmPassword } = form
    if (newPassword !== confirmPassword) {
      setError('The two new passwords do not match.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const { data } = await axiosInstance.put('/dealer/change-password', { currentPassword, newPassword })
      toast.success(data.message)
      dispatch(authAction.logout())
      navigate('/auth/login', { replace: true })
    } catch (err) {
      setError(requestError(err, 'Could not change your password.'))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <FormError>{error}</FormError>
      <Field label="Current password"><input type="password" name="currentPassword" autoComplete="current-password" required value={form.currentPassword} onChange={handleChange} className={inputClass} /></Field>
      <Field label="New password" hint="At least 8 characters."><input type="password" name="newPassword" autoComplete="new-password" required minLength={8} maxLength={128} value={form.newPassword} onChange={handleChange} className={inputClass} /></Field>
      <Field label="Repeat new password"><input type="password" name="confirmPassword" autoComplete="new-password" required value={form.confirmPassword} onChange={handleChange} className={inputClass} /></Field>
      <button type="submit" disabled={saving} className={primaryButton}>{saving ? 'Changing…' : 'Change password'}</button>
      <p className="text-xs text-slate-500">You will be signed out on every device.</p>
    </form>
  )
}

const DealerSettings = () => {
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const load = async () => {
      setError('')
      try {
        const { data } = await axiosInstance.get('/dealer/profile', { signal: controller.signal })
        setProfile(data.profile)
      } catch (err) {
        if (!controller.signal.aborted) setError(requestError(err, 'Could not load your shop details.'))
      }
    }
    load()
    return () => controller.abort()
  }, [reloadKey])

  if (error) return <ErrorState compact message={error} onRetry={() => setReloadKey((key) => key + 1)} />
  if (!profile) return <div className="flex justify-center py-12" role="status" aria-label="Loading shop details"><Loader2 className="h-8 w-8 animate-spin text-indigo-600" /></div>

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <h2 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">Shop settings</h2>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <Card title="Shop details" className="lg:col-span-2" action={<StatusBadge status={profile.status} />}>
          <ProfileForm profile={profile} onSaved={setProfile} />
          <div className="mt-6 border-t border-slate-200 pt-4">
            <h3 className="text-sm font-semibold text-slate-900">Submitted certificates</h3>
            <ul className="mt-2 space-y-2">
              {profile.certificates.map((name, index) => (
                <li key={`${name}-${index}`} className="flex items-center gap-2 text-sm text-slate-600"><FileText className="h-4 w-4 shrink-0" aria-hidden="true" /><span className="truncate">{name}</span></li>
              ))}
            </ul>
          </div>
        </Card>
        <Card title="Change password"><PasswordForm /></Card>
      </div>
    </div>
  )
}

export default DealerSettings
