import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiError } from '../api/functions'
import { api } from '../api/api'
import { useI18n } from '../i18n'
import Header from '../components/header'
import Footer from '../components/footer'
import ResetProgress, { type ResetStep } from '../components/login/ResetProg'
import AuthStatus from '../components/login/AuthStat'
import PasswordInput from '../components/ui/PasswordInput'
import type { ResetPasswordForm } from '../types/forms'

export default function ResetPass() {
  const { t } = useI18n()
  const navigate = useNavigate()

  const [step, setStep] = useState<ResetStep>('email')
  const [form, setForm] = useState<ResetPasswordForm>({ email: '', code: '', password: '', verifyPassword: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const sendCode = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null); setSuccess(null); setLoading(true)
    try {
      const res = await api('/auth/send-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) { setError(apiError(body, t('Could not send verification code.'))); return }
      setStep('verify')
      setSuccess(t('If an account exists for this email, a code was sent.'))
    } catch {
      setError(t('Server unavailable. Try again later.'))
    } finally {
      setLoading(false)
    }
  }

  const verifyCode = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null); setSuccess(null); setLoading(true)
    try {
      const res = await api('/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email, code: form.code }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) { setError(apiError(body, t('Invalid or expired verification code.'))); return }
      setStep('reset')
      setSuccess(t('Email verified. You can now reset your password.'))
    } catch {
      setError(t('Server unavailable. Try again later.'))
    } finally {
      setLoading(false)
    }
  }

  const resetPassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null); setSuccess(null)
    if (form.password !== form.verifyPassword) { setError(t('Passwords do not match.')); return }
    setLoading(true)
    try {
      const res = await api('/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email, code: form.code, password: form.password }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) { setError(apiError(body, t('Password reset failed. Try again.'))); return }
      navigate('/login')
    } catch {
      setError(t('Server unavailable. Try again later.'))
    } finally {
      setLoading(false)
    }
  }

  const resendCode = async () => {
    setError(null); setSuccess(null); setLoading(true)
    try {
      const res = await api('/auth/send-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) { setError(apiError(body, t('Could not resend code.'))); return }
      setSuccess(t('If an account exists for this email, a new code will arrive shortly.'))
    } catch {
      setError(t('Server unavailable. Try again later.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-bg-base flex flex-col">
      <Header />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-bg-surface border border-border-subtle rounded-xl p-6">

          <h1 className="text-2xl font-bold text-text-primary mb-2">
            {step === 'email' && t('Forgot Password')}
            {step === 'verify' && t('Verify Your Email')}
            {step === 'reset' && t('Reset Password')}
          </h1>

          <p className="text-sm text-text-secondary mb-6 break-words [overflow-wrap:anywhere]">
            {step === 'email' && t('Enter your email address and we will send you a verification code.')}
            {step === 'verify' && t('We sent a verification code to {email}. Enter it below.', { email: form.email })}
            {step === 'reset' && t('Create a new password for your account.')}
          </p>

          <ResetProgress step={step} />

          {step === 'email' && (
            <form onSubmit={sendCode} className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-[13px] font-medium text-text-light mb-1.5">
                  {t('Email Address')}
                </label>
                <input
                  id="email"
                  type="email"
                  placeholder={t('Enter your email')}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                  autoComplete="email"
                  className="w-full bg-bg-elevated border border-border-subtle rounded-lg px-3.5 py-2.5 text-[14px] text-text-primary placeholder-text-muted focus:outline-none focus:ring-1 focus:ring-brand focus:border-brand"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-brand hover:bg-brand-hover disabled:opacity-50 text-white font-medium rounded-lg py-2.5"
              >
                {loading ? t('Sending...') : t('Send Verification Code')}
              </button>
            </form>
          )}

          {step === 'verify' && (
            <form onSubmit={verifyCode} className="space-y-4">
              <div>
                <label htmlFor="code" className="block text-[13px] font-medium text-text-light mb-1.5">
                  {t('Verification Code')}
                </label>
                <input
                  id="code"
                  type="text"
                  inputMode="numeric"
                  placeholder={t('Enter the code')}
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.replace(/\D/g, '') })}
                  required
                  minLength={6}
                  maxLength={6}
                  className="w-full bg-bg-elevated border border-border-subtle rounded-lg px-3.5 py-2.5 text-[14px] text-text-primary placeholder-text-muted focus:outline-none focus:ring-1 focus:ring-brand focus:border-brand tracking-widest"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-brand hover:bg-brand-hover disabled:opacity-50 text-white font-medium rounded-lg py-2.5"
              >
                {loading ? t('Verifying...') : t('Verify Code')}
              </button>
              <button
                type="button"
                onClick={resendCode}
                disabled={loading}
                className="w-full text-sm text-text-secondary hover:text-text-primary"
              >
                {t('Resend Code')}
              </button>
            </form>
          )}

          {step === 'reset' && (
            <form onSubmit={resetPassword} className="space-y-4">
              <div>
                <label htmlFor="password" className="block text-[13px] font-medium text-text-light mb-1.5">
                  {t('New Password')}
                </label>
                <PasswordInput
                  id="password"
                  placeholder={t('Create a strong password')}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                  minLength={8}
                  maxLength={72}
                  autoComplete="new-password"
                  visible={showPassword}
                  onToggleVisibility={() => setShowPassword((prev) => !prev)}
                  className="w-full bg-bg-elevated border border-border-subtle rounded-lg px-3.5 py-2.5 text-[14px] text-text-primary placeholder-text-muted focus:outline-none focus:ring-1 focus:ring-brand focus:border-brand"
                />
              </div>
              <div>
                <label htmlFor="verifyPassword" className="block text-[13px] font-medium text-text-light mb-1.5">
                  {t('Confirm New Password')}
                </label>
                <PasswordInput
                  id="verifyPassword"
                  placeholder={t('Confirm your password')}
                  value={form.verifyPassword}
                  onChange={(e) => setForm({ ...form, verifyPassword: e.target.value })}
                  required
                  minLength={8}
                  maxLength={72}
                  autoComplete="new-password"
                  visible={showPassword}
                  onToggleVisibility={() => setShowPassword((prev) => !prev)}
                  className="w-full bg-bg-elevated border border-border-subtle rounded-lg px-3.5 py-2.5 text-[14px] text-text-primary placeholder-text-muted focus:outline-none focus:ring-1 focus:ring-brand focus:border-brand"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-brand hover:bg-brand-hover disabled:opacity-50 text-white font-medium rounded-lg py-2.5"
              >
                {loading ? t('Resetting...') : t('Reset Password')}
              </button>
            </form>
          )}

          <AuthStatus error={error} success={success} />

          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="text-sm text-text-secondary hover:text-text-primary"
            >
              {t('Back to Login')}
            </button>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}