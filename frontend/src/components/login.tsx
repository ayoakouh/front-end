// ── NEW FILE: frontend/src/components/login.tsx
// ── CHANGED: ported from abrami's src/components/login.tsx onto the hash router.
//    * react-router <Link>/useNavigate  ->  navigate() from src/router
//    * colours moved onto our design tokens
//    * after login we refresh the auth store (no full page reload needed)
import { useState, type FormEvent } from 'react'
import { apiError } from '../api/functions'
import { api, setAccessToken, loadCurrentUser } from '../api/api'
import { navigate } from '../router'
import Signin from '../components/Signin'

export default function LoginCom()
{
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)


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
        setError(apiError(body, 'Login failed. Please try again.'))
        return
      }

      const data = await res.json()
      setAccessToken(data.access_token)
      await loadCurrentUser()
      navigate('/')
    } catch {
      setError('Cannot reach the server. Please try again in a moment.')
    } finally {
      setLoading(false)
    }
  }

    return (
        <section className="lg:col-span-5 flex justify-center lg:justify-end">
            <div className="w-full max-w-[460px] bg-[#14151C] border border-[#2A2B35] rounded-2xl p-8 sm:p-10 shadow-2xl relative">
              <div className="mb-7">
                <h2 className="font-['Newsreader', Georgia, serif] text-3xl sm:text-4xl font-normal text-[#F4F4F7] mb-3">
                  Welcome back.
                </h2>
                <p className="text-[#9E9EA7] text-xs sm:text-sm">
                  Enter your email and password to log in to your account.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label htmlFor="email" className="block text-xs font-semibold text-[#C4C9D5] mb-2">
                    Email address
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="email@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full bg-[#1A1B22] border border-[#2A2B35] rounded-lg px-4 py-3 text-sm text-[#F4F4F7] placeholder-[#5D5E6B] focus:outline-none focus:border-[#6C63FF] focus:ring-1 focus:ring-[#6C63FF] transition-all duration-150"
                  />
                </div>

                <div>
                  <label htmlFor="password" className="block text-xs font-semibold text-[#C4C9D5] mb-2">
                    Password
                  </label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full bg-[#1A1B22] border border-[#2A2B35] rounded-lg px-4 py-3 text-sm text-[#F4F4F7] placeholder-[#5D5E6B] focus:outline-none focus:border-[#6C63FF] focus:ring-1 focus:ring-[#6C63FF] transition-all duration-150"
                  />
                </div>

                {error && (
                  <div className="text-red-400 text-xs bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
                    {error}
                  </div>
                )}

                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-[#6C63FF] hover:bg-[#7F77FF] text-white font-medium text-sm py-3 px-4 rounded-lg shadow-sm hover:shadow transition duration-150 ease-in-out cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Logging in...' : 'Log In'}
                  </button>
                </div>

                <Signin />

                <div className="pt-2 flex items-center justify-center gap-4 text-xs">
                  <div>
                    <span className="text-[#9E9EA7]">New here? </span>
                    <button
                      type="button"
                      onClick={() => navigate('/register')}
                      className="text-[#C4C9D5] hover:text-white font-medium underline underline-offset-4 decoration-[#5D5E6B] hover:decoration-white transition-colors cursor-pointer"
                    >
                      Create an account
                    </button>
                  </div>

                  <div>
                    <span className="text-[#9E9EA7]">Reset Password? </span>
                    <button
                      type="button"
                      onClick={() => navigate('/reset_pass')}
                      className="text-[#C4C9D5] hover:text-white font-medium underline underline-offset-4 decoration-[#5D5E6B] hover:decoration-white transition-colors cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </section>
    )
}
