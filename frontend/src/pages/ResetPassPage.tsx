// ── NEW FILE: frontend/src/pages/ResetPassPage.tsx
// ── CHANGED: abrami's pages/reset_pass.tsx ported onto our hash router + tokens.
//    * react-router useNavigate -> navigate()
//    * Header/Footer -> our NexusHeader/NexusFooter
//    * POST /auth/send-password | /auth/verify | /auth/reset-password (unchanged endpoints)
import { useState, type FormEvent } from 'react'
import { apiError } from '../api/functions'
import { navigate } from '../router'
import NexusHeader from '../components/layout/NexusHeader'
import NexusFooter from '../components/layout/NexusFooter'

type Step = 'email' | 'verify' | 'reset'

export default function ResetPassPage() {
    const [step, setStep] = useState<Step>('email')

    const [email, setEmail] = useState('')
    const [code, setCode] = useState('')
    const [password, setPassword] = useState('')
    const [verifyPassword, setVerifyPassword] = useState('')

    const [error, setError] = useState<string | null>(null)
    const [success, setSuccess] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)

    const sendCode = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setError(null)
        setSuccess(null)
        setLoading(true)

        try {
            const res = await fetch('/auth/send-password', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({ email })
            })

            const body = await res.json().catch(() => ({}))

            if (!res.ok) {
                setError(apiError(body, 'Could not send verification code.'))
                return
            }

            setStep('verify')
            setSuccess('Verification code sent to your email.')
        } catch {
            setError('Server unavailable. Try again later.')
        } finally {
            setLoading(false)
        }
    }


    const verifyCode = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setError(null)
        setSuccess(null)
        setLoading(true)

        try {
            const res = await fetch('/auth/verify', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email, code })
            })

            const body = await res.json().catch(() => ({}))

            if (!res.ok) {
                setError(apiError(body, 'Invalid or expired verification code.'))
                return
            }

            setStep('reset')
            setSuccess('Email verified. You can now reset your password.')
        } catch {
            setError('Server unavailable. Try again later.')
        } finally {
            setLoading(false)
        }
    }

    const resetPassword = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setError(null)
        setSuccess(null)

        if (password !== verifyPassword) {
            setError('Passwords do not match.')
            return
        }

        setLoading(true)

        try {
            const res = await fetch('/auth/reset-password', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    email,
                    code,
                    password
                })
            })

            const body = await res.json().catch(() => ({}))

            if (!res.ok) {
                setError(apiError(body, 'Password reset failed. Try again.'))
                return
            }

            navigate('/login')
        } catch {
            setError('Server unavailable. Try again later.')
        } finally {
            setLoading(false)
        }
    }

    const resendCode = async () => {
        setError(null)
        setSuccess(null)
        setLoading(true)

        try {
            const res = await fetch('/auth/send-password', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email })
            })

            const body = await res.json().catch(() => ({}))

            if (!res.ok) {
                setError(apiError(body, 'Could not resend code.'))
                return
            }

            setSuccess('A new verification code has been sent.')
        } catch {
            setError('Server unavailable. Try again later.')
        } finally {
            setLoading(false)
        }
    }

    const inputCls = "w-full bg-[#1A1B22] border border-[#2A2B35] rounded-lg px-3.5 py-2.5 text-[14px] text-[#F4F4F7] placeholder-[#5D5E6B] focus:outline-none focus:ring-1 focus:ring-[#6C63FF] focus:border-[#6C63FF] transition-colors"
    const buttonCls = "w-full bg-[#6C63FF] hover:bg-[#7F77FF] disabled:opacity-50 text-white font-medium rounded-lg py-2.5 transition-colors"

    return (
        <div className="min-h-screen flex flex-col bg-[#0E0F13] text-[#F4F4F7] antialiased">
        <NexusHeader />
        <main className="flex-1 flex items-center justify-center px-4 py-16">
            <div className="w-full max-w-md bg-[#14151C] border border-[#2A2B35] rounded-xl p-6">

                <h1 className="font-['Newsreader', Georgia, serif] text-2xl text-[#F4F4F7] mb-2">
                    {step === 'email' && 'Forgot Password'}
                    {step === 'verify' && 'Verify Your Email'}
                    {step === 'reset' && 'Reset Password'}
                </h1>

                <p className="text-sm text-[#9E9EA7] mb-6">
                    {step === 'email' &&
                        'Enter your email address and we will send you a verification code.'}

                    {step === 'verify' &&
                        `We sent a verification code to ${email}. Enter it below.`}

                    {step === 'reset' &&
                        'Create a new password for your account.'}
                </p>


                <div className="flex gap-2 mb-6">
                    {['email', 'verify', 'reset'].map((s, i) => {
                        const active = ['email', 'verify', 'reset'].indexOf(step) >= i

                        return (
                            <div
                                key={s}
                                className={`h-1.5 flex-1 rounded-full ${
                                    active ? 'bg-[#6C63FF]' : 'bg-[#2A2B35]'
                                }`}
                            />
                        )
                    })}
                </div>


                {step === 'email' && (
                    <form onSubmit={sendCode} className="space-y-4">
                        <div>
                            <label htmlFor="email" className="block text-[13px] font-medium text-[#C4C9D5] mb-1.5">
                                Email Address
                            </label>
                            <input
                                id="email"
                                type="email"
                                placeholder="Enter your email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                autoComplete="email"
                                className={inputCls}
                            />
                        </div>

                        <button type="submit" disabled={loading} className={buttonCls}>
                            {loading ? 'Sending...' : 'Send Verification Code'}
                        </button>
                    </form>
                )}

                {step === 'verify' && (
                    <form onSubmit={verifyCode} className="space-y-4">
                        <div>
                            <label htmlFor="code" className="block text-[13px] font-medium text-[#C4C9D5] mb-1.5">
                                Verification Code
                            </label>
                            <input
                                id="code"
                                type="text"
                                inputMode="numeric"
                                placeholder="Enter the code"
                                value={code}
                                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                                required
                                minLength={6}
                                maxLength={6}
                                className={`${inputCls} tracking-widest`}
                            />
                        </div>

                        <button type="submit" disabled={loading} className={buttonCls}>
                            {loading ? 'Verifying...' : 'Verify Code'}
                        </button>

                        <button
                            type="button"
                            onClick={resendCode}
                            disabled={loading}
                            className="w-full text-sm text-[#9E9EA7] hover:text-white transition-colors"
                        >
                            Resend Code
                        </button>
                    </form>
                )}

                {step === 'reset' && (
                    <form onSubmit={resetPassword} className="space-y-4">
                        <div>
                            <label htmlFor="password" className="block text-[13px] font-medium text-[#C4C9D5] mb-1.5">
                                New Password
                            </label>
                            <input
                                id="password"
                                type="password"
                                placeholder="Create a strong password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                minLength={8}
                                autoComplete="new-password"
                                className={inputCls}
                            />
                        </div>

                        <div>
                            <label htmlFor="verifyPassword" className="block text-[13px] font-medium text-[#C4C9D5] mb-1.5">
                                Confirm New Password
                            </label>
                            <input
                                id="verifyPassword"
                                type="password"
                                placeholder="Confirm your password"
                                value={verifyPassword}
                                onChange={(e) => setVerifyPassword(e.target.value)}
                                required
                                minLength={8}
                                autoComplete="new-password"
                                className={inputCls}
                            />
                        </div>

                        <button type="submit" disabled={loading} className={buttonCls}>
                            {loading ? 'Resetting...' : 'Reset Password'}
                        </button>
                    </form>
                )}

                {error && (
                    <p className="text-sm text-red-400 mt-4">{error}</p>
                )}

                {success && (
                    <p className="text-sm text-green-400 mt-4">{success}</p>
                )}

                <div className="mt-6 text-center">
                    <button
                        type="button"
                        onClick={() => navigate('/login')}
                        className="text-sm text-[#9E9EA7] hover:text-white transition-colors"
                    >
                        Back to Login
                    </button>
                </div>
            </div>
        </main>
        <NexusFooter />
        </div>
    )
}
