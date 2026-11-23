import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'       
import {apiError} from '../utils/functions'
import {api, setAccessToken} from '../utils/api'
                                                           
export default function LoginCom()
{
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)         
    const [error, setError] = useState<string | null>(null)
    const navigate = useNavigate()

    
    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
//      const res = await fetch(`/auth/login`, {
	const res = await api('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
//        credentials: 'include',
        body: JSON.stringify({ email, password }),
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        // setError(body.detail ?? 'Login failed. Please try again.')
        setError(apiError(body, 'Login failed. Please try again.'))
        return 
      }

      const data = await res.json()
      setAccessToken(data.access_token)
      navigate('/profile')
    } catch {
      setError('Cannot reach the server. Please try again in a moment.')
    } finally {
      setLoading(false)
    }
  }
    
    return (
        <section className="lg:col-span-5 flex justify-center lg:justify-end">
            <div className="w-full max-w-[460px] bg-[#161820] border border-[#242834] rounded-2xl p-8 sm:p-10 shadow-2xl relative">
              <div className="mb-7">
                <h2 className="font-serif text-3xl sm:text-4xl font-normal text-white mb-3">
                  Welcome back.
                </h2>
                <p className="text-gray-400 text-xs sm:text-sm">
                  Enter your email and password to log in to your account.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label htmlFor="email" className="block text-xs font-semibold text-gray-300 mb-2">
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
                    className="w-full bg-[#1e212b] border border-[#2d313f] rounded-lg px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none transition-all duration-150"
                  />
                </div>

                <div>
                  <label htmlFor="password" className="block text-xs font-semibold text-gray-300 mb-2">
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
                    className="w-full bg-[#1e212b] border border-[#2d313f] rounded-lg px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none transition-all duration-150"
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
                    className="w-full bg-[#6366f1] hover:bg-[#5254e0] text-white font-medium text-sm py-3 px-4 rounded-lg shadow-sm hover:shadow transition duration-150 ease-in-out cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Logging in…' : 'Log In'}
                  </button>
                </div>

                <div className="pt-2 flex items-center justify-center gap-4 text-xs">
                  <div>
                    <span className="text-gray-400">New here? </span>
                    <Link
                      to="/register"
                      className="text-gray-200 hover:text-white font-medium underline underline-offset-4 decoration-gray-600 hover:decoration-white transition-colors"
                    >
                      Create an account
                    </Link>
                  </div>

                  <div>
                    <span className="text-gray-400">Reset Password? </span>
                    <Link
                      to="/reset_pass"
                      className="text-gray-200 hover:text-white font-medium underline underline-offset-4 decoration-gray-600 hover:decoration-white transition-colors"
                    >
                      Reset
                    </Link>
                  </div>
                </div>
              </form>
            </div>
          </section>
    )
}
