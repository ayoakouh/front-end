import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiError } from '../../api/functions'
import { api } from '../../api/api'
import { useI18n } from '../../i18n'
import AuthInput from '../login/AuthInput'
import AuthLinks from '../login/AuthLink'
import Signin from '../Signin'

export default function RegisterCom() {
  const { t } = useI18n()
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [verifyPassword, setVerifyPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)

    if (password !== verifyPassword) {
      setError(t('Passwords do not match.'))
      return
    }

    setLoading(true)

    try {
      const res = await api('/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password }),
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        setError(apiError(body, t('Registration failed. Please try again.')))
        return
      }

      navigate('/login')
    } catch {
      setError(t('Cannot reach the server. Is the backend running?'))
    } finally {
      setLoading(false)
    }
  }
  return (
    <section className="lg:col-span-5 flex justify-center lg:justify-end">
      <div className="w-full max-w-[460px] bg-[#161820] border border-[#242834] rounded-2xl p-6 sm:p-10 shadow-2xl relative">
        <div className="mb-7">
          <h2
            id="register-heading"
            className="font-serif text-3xl sm:text-4xl font-normal text-white mb-3"
          >
            {t('Create your account')}
          </h2>
          <p className="text-gray-400 text-xs sm:text-sm">
            {t('Your knowledge is the starting point.')}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <AuthInput
            id="username"
            label="Username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="e.g. maya_chen"
            autoComplete="username"
          />

          <AuthInput
            id="email"
            label="Email address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
          />

          <AuthInput
            id="password"
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Create a strong password"
            autoComplete="new-password"
            visible={showPassword}
            onToggleVisibility={() => setShowPassword((prev) => !prev)}
          />

          <AuthInput
            id="verifyPassword"
            label="Verify Password"
            type="password"
            value={verifyPassword}
            onChange={(e) => setVerifyPassword(e.target.value)}
            placeholder="Confirm your password"
            autoComplete="new-password"
            visible={showPassword}
            onToggleVisibility={() => setShowPassword((prev) => !prev)}
          />

          {error && (
            <div className="text-red-400 text-xs bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <div className="pt-1">
            <p className="text-[13px] text-[#71788a] leading-normal">
              {t('Start with your email. Your expertise interview comes next.')}
            </p>
          </div>

          <div className="pt-1">
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#6366f1] hover:bg-[#5254e0] text-white font-medium text-sm py-3 px-4 rounded-lg shadow-sm hover:shadow transition duration-150 ease-in-out cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? t('Creating Account...') : t('Create Account')}
            </button>
          </div>

          <Signin />

          <AuthLinks mode="register" />
        </form>
      </div>
    </section>
  )
}