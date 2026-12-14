import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { apiError } from '../../api/functions'
import { api, setAccessToken, setCurrentUser } from '../../api/api'
import { useI18n } from '../../i18n'
import Signin from '../../components/Signin'
import AuthInput from './AuthInput'
import AuthLinks from './AuthLink'
import type { LoginForm } from '../../types/forms'

export default function LoginCom() {
  const { t } = useI18n()
  const [form, setForm] = useState<LoginForm>({ email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [searchParams, setSearchParams] = useSearchParams()
  const [error, setError] = useState<string | null>(searchParams.get('error'))
  const [twoFaToken, setTwoFaToken] = useState<string | null>(null)
  const [twoFaPending, setTwoFaPending] = useState<boolean>(() => searchParams.get('2fa') === '1')
  const [twoFaCode, setTwoFaCode] = useState('')
  const navigate = useNavigate()

  // Strip ?2fa=1 from the address bar after entering 2FA mode
  useEffect(() => {
    if (searchParams.has('2fa')) {
      const next = new URLSearchParams(searchParams)
      next.delete('2fa')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, setSearchParams])

  const finishLogin = async (accessToken: string) => {
    setAccessToken(accessToken)
    let nextPath = '/interview'
    try {
      const me = await api('/auth/me')
      if (me.ok) {
        const meData = await me.json()
        setCurrentUser(meData)
        nextPath = (meData.interview_passed || meData.interview_status === 'failed')
          ? '/feed'
          : '/interview'
      }
    } catch { /* session still works; profile will fetch it */ }
    navigate(nextPath)
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const res = await api('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        setError(apiError(body, t('Login failed. Please try again.')))
        return
      }

      const data = await res.json()
      if (data?.requires_2fa && typeof data?.temp_token === 'string') {
        setTwoFaToken(data.temp_token)
        setTwoFaPending(true)
        setTwoFaCode('')
        return
      }

      await finishLogin(data.access_token)
    } catch {
      setError(t('Cannot reach the server. Please try again in a moment.'))
    } finally {
      setLoading(false)
    }
  }

  const handleTwoFaSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!twoFaPending && !twoFaToken) return
    setError(null)
    const cleaned = twoFaCode.replace(/\s+/g, '')
    if (!/^\d{6}$/.test(cleaned)) {
      setError(t('Enter the 6-digit code from your authenticator app.'))
      return
    }

    setLoading(true)
    try {
      const payload = twoFaToken ? { temp_token: twoFaToken, code: cleaned } : { code: cleaned }
      const res = await api('/auth/2fa/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        setError(apiError(body, t('Invalid verification code.')))
        return
      }

      const data = await res.json()
      await finishLogin(data.access_token)
    } catch {
      setError(t('Cannot reach the server. Please try again in a moment.'))
    } finally {
      setLoading(false)
    }
  }

  if (twoFaPending || twoFaToken) {
    return (
      <section className="lg:col-span-5 flex justify-center lg:justify-end">
        <div className="w-full max-w-[460px] bg-bg-surface border border-border-subtle rounded-2xl p-6 sm:p-10 shadow-2xl relative">
          <div className="mb-7">
            <h2 className="font-serif text-3xl sm:text-4xl font-normal text-text-primary mb-3">
              {t('Two-Factor Verification')}
            </h2>
            <p className="text-text-secondary text-xs sm:text-sm">
              {t('Enter the 6-digit code from your authenticator app to finish logging in.')}
            </p>
          </div>

          <form onSubmit={handleTwoFaSubmit} className="space-y-5">
            <div>
              <label htmlFor="twofa-code" className="block text-xs font-medium text-text-light mb-2">
                {t('Verification code')}
              </label>
              <input
                id="twofa-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                maxLength={6}
                placeholder="123456"
                value={twoFaCode}
                onChange={(e) => setTwoFaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                dir="ltr"
                className="w-full px-4 py-3 rounded-lg bg-bg-base border border-border-subtle text-center text-lg tracking-[0.35em] font-mono text-text-primary placeholder-text-muted focus:outline-none focus:border-brand"
              />
            </div>

            {error && (
              <div className="text-red-700 dark:text-red-400 text-xs bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
                {error}
              </div>
            )}

            <div className="pt-1 space-y-3">
              <button
                type="submit"
                disabled={loading || twoFaCode.length !== 6}
                className="w-full bg-brand hover:bg-brand-hover text-white font-medium text-sm py-3 px-4 rounded-lg shadow-sm hover:shadow transition duration-150 ease-in-out cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? t('Verifying...') : t('Verify & Log In')}
              </button>

              <button
                type="button"
                onClick={() => {
                  setTwoFaToken(null)
                  setTwoFaPending(false)
                  setTwoFaCode('')
                  setError(null)
                }}
                className="w-full py-2.5 text-xs font-medium text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
              >
                {t('Back to login')}
              </button>
            </div>
          </form>
        </div>
      </section>
    )
  }

  return (
    <section className="lg:col-span-5 flex justify-center lg:justify-end">
      <div className="w-full max-w-[460px] bg-bg-surface border border-border-subtle rounded-2xl p-6 sm:p-10 shadow-2xl relative">
        <div className="mb-7">
          <h2 className="font-serif text-3xl sm:text-4xl font-normal text-text-primary mb-3">
            {t('Welcome back.')}
          </h2>
          <p className="text-text-secondary text-xs sm:text-sm">
            {t('Enter your email and password to log in to your account.')}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <AuthInput
            id="email"
            label="Email address"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="email@example.com"
            autoComplete="email"
            required
            pattern="[^\s@]+@[^\s@]+\.[^\s@]+"
          />

          <AuthInput
            id="password"
            label="Password"
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="Enter your password"
            autoComplete="current-password"
            required
            minLength={8}
            maxLength={72}
          />

          {error && (
            <div className="text-red-400 text-xs bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <div className="pt-1">
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-brand hover:bg-brand-hover text-white font-medium text-sm py-3 px-4 rounded-lg shadow-sm hover:shadow transition duration-150 ease-in-out cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? t('Logging in…') : t('Log In')}
            </button>
          </div>

          <Signin />

          <AuthLinks mode="login" />
        </form>
      </div>
    </section>
  )
}