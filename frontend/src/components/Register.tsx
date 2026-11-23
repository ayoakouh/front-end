import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiError } from '../utils/functions'

export default function RegisterCom() {
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [verifyPassword, setVerifyPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)

    if (password !== verifyPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)

    try {
      const res = await fetch('/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password }),
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        setError(apiError(body, 'Registration failed. Please try again.'))
        return
      }

      navigate('/login')
    } catch {
      setError('Cannot reach the server. Is the backend running?')
    } finally {
      setLoading(false)
    }
  }

  return (
      <div className="lg:col-span-6 flex justify-center lg:justify-end">
        <div className="w-full max-w-[440px] bg-[#15171f] border border-[#232733] rounded-2xl p-7 sm:p-9 shadow-2xl">
          <div className="mb-6">
            <h2
              id="register-heading"
              className="font-serif text-3xl sm:text-[2rem] text-[#f4f5f7] font-normal tracking-tight mb-2"
            >
              Create your account
            </h2>
            <p className="text-[14px] text-[#787f91]">
              Your knowledge is the starting point.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="username" className="block text-[13px] font-medium text-[#c0c5d2] mb-1.5">
                Full name
              </label>
              <input
                id="username"
                name="username"
                type="text"
                placeholder="e.g. Maya Chen"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                minLength={3}
                maxLength={20}
                className="w-full bg-[#1b1d28] border border-[#292e3d] rounded-lg px-3.5 py-2.5 text-[14px] text-white placeholder-[#51576b] focus:outline-none focus:ring-1 focus:ring-[#675cfb] focus:border-[#675cfb] transition-colors"
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-[13px] font-medium text-[#c0c5d2] mb-1.5">
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full bg-[#1b1d28] border border-[#292e3d] rounded-lg px-3.5 py-2.5 text-[14px] text-white placeholder-[#51576b] focus:outline-none focus:ring-1 focus:ring-[#675cfb] focus:border-[#675cfb] transition-colors"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-[13px] font-medium text-[#c0c5d2] mb-1.5">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                placeholder="Create a strong password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                className="w-full bg-[#1b1d28] border border-[#292e3d] rounded-lg px-3.5 py-2.5 text-[14px] text-white placeholder-[#51576b] focus:outline-none focus:ring-1 focus:ring-[#675cfb] focus:border-[#675cfb] transition-colors"
              />
            </div>

            <div>
              <label htmlFor="verifyPassword" className="block text-[13px] font-medium text-[#c0c5d2] mb-1.5">
                Verify Password
              </label>
              <input
                id="verifyPassword"
                name="verifyPassword"
                type="password"
                placeholder="Confirm your password"
                value={verifyPassword}
                onChange={(e) => setVerifyPassword(e.target.value)}
                required
                minLength={8}
                className="w-full bg-[#1b1d28] border border-[#292e3d] rounded-lg px-3.5 py-2.5 text-[14px] text-white placeholder-[#51576b] focus:outline-none focus:ring-1 focus:ring-[#675cfb] focus:border-[#675cfb] transition-colors"
              />
            </div>

            {error && (
              <div className="text-red-400 text-xs bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
                {error}
              </div>
            )}

            <div className="pt-1">
              <p className="text-[13px] text-[#71788a] leading-normal">
                Start with your email. Your expertise interview comes next.
              </p>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 bg-[#675cfb] hover:bg-[#574cf0] active:bg-[#4b40e3] text-white font-medium text-[14.5px] rounded-lg shadow-sm transition-colors duration-150 flex items-center justify-center cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? 'Creating Account...' : 'Create Account'}
              </button>
            </div>

            <div className="pt-2 text-center">
              <p className="text-[13px] text-[#868d9e]">
                Already part of the community?{' '}
                <Link to="/login" className="text-[#cfd4e2] hover:text-white font-medium transition-colors">
                  Log In
                </Link>
              </p>
            </div>
          </form>
        </div>
      </div>
  )
}