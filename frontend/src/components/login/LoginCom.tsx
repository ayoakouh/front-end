import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { apiError } from '../../api/functions'
import { api, setAccessToken, setCurrentUser } from '../../api/api'
import { useI18n } from '../../i18n'
import Signin from '../../components/Signin'
import AuthInput from './AuthInput'
import AuthLinks from './AuthLink'

export default function LoginCom() {
  const { t } = useI18n()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [searchParams, setSearchParams] = useSearchParams()
  const [error, setError] = useState<string | null>(searchParams.get('error'))
  const [twoFaToken, setTwoFaToken] = useState<string | null>(() => searchParams.get('2fa_token'))
  const [twoFaCode, setTwoFaCode] = useState('')
  const navigate = useNavigate()

  // Strip ?2fa_token=... from the address bar after capturing it in component state
  useEffect(() => {
    if (searchParams.has('2fa_token')) {
      const next = new URLSearchParams(searchParams)
      next.delete('2fa_token')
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
        nextPath = meData.interview_passed ? '/feed' : '/interview'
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
        body: JSON.stringify({ email, password }),
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        setError(apiError(body, t('Login failed. Please try again.')))
        return
      }

      const data = await res.json()
      if (data?.requires_2fa && typeof data?.temp_token === 'string') {
        setTwoFaToken(data.temp_token)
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
    if (!twoFaToken) return
    setError(null)
    const cleaned = twoFaCode.replace(/\s+/g, '')
    if (!/^\d{6}$/.test(cleaned)) {
      setError(t('Enter the 6-digit code from your authenticator app.'))
      return
    }

    setLoading(true)
    try {
      const res = await api('/auth/2fa/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ temp_token: twoFaToken, code: cleaned }),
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

  if (twoFaToken) {
    return (
      <section className="lg:col-span-5 flex justify-center lg:justify-end">
        <div className="w-full max-w-[460px] bg-[#161820] border border-[#242834] rounded-2xl p-6 sm:p-10 shadow-2xl relative">
          <div className="mb-7">
            <h2 className="font-serif text-3xl sm:text-4xl font-normal text-white mb-3">
              {t('Two-Factor Verification')}
            </h2>
            <p className="text-gray-400 text-xs sm:text-sm">
              {t('Enter the 6-digit code from your authenticator app to finish logging in.')}
            </p>
          </div>

          <form onSubmit={handleTwoFaSubmit} className="space-y-5">
            <div>
              <label htmlFor="twofa-code" className="block text-xs font-medium text-gray-300 mb-2">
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
                className="w-full px-4 py-3 rounded-lg bg-[#0E0F13] border border-[#2A2B35] text-center text-lg tracking-[0.35em] font-mono text-white placeholder-gray-600 focus:outline-none focus:border-[#6366f1]"
              />
            </div>

            {error && (
              <div className="text-red-400 text-xs bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
                {error}
              </div>
            )}

            <div className="pt-1 space-y-3">
              <button
                type="submit"
                disabled={loading || twoFaCode.length !== 6}
                className="w-full bg-[#6366f1] hover:bg-[#5254e0] text-white font-medium text-sm py-3 px-4 rounded-lg shadow-sm hover:shadow transition duration-150 ease-in-out cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? t('Verifying...') : t('Verify & Log In')}
              </button>

              <button
                type="button"
                onClick={() => {
                  setTwoFaToken(null)
                  setTwoFaCode('')
                  setError(null)
                }}
                className="w-full py-2.5 text-xs font-medium text-gray-400 hover:text-gray-200 transition-colors cursor-pointer"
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
      <div className="w-full max-w-[460px] bg-[#161820] border border-[#242834] rounded-2xl p-6 sm:p-10 shadow-2xl relative">
        <div className="mb-7">
          <h2 className="font-serif text-3xl sm:text-4xl font-normal text-white mb-3">
            {t('Welcome back.')}
          </h2>
          <p className="text-gray-400 text-xs sm:text-sm">
            {t('Enter your email and password to log in to your account.')}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <AuthInput
            id="email"
            label="Email address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="email@example.com"
            autoComplete="email"
          />

          <AuthInput
            id="password"
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            autoComplete="current-password"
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
              className="w-full bg-[#6366f1] hover:bg-[#5254e0] text-white font-medium text-sm py-3 px-4 rounded-lg shadow-sm hover:shadow transition duration-150 ease-in-out cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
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