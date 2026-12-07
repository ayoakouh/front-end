import { useState, type FormEvent } from 'react'
import { api, setAccessToken } from '../../api/api'
import { apiError } from '../../api/functions'
import { useI18n } from '../../i18n'
import PasswordInput from '../ui/PasswordInput'

type TwoFactorSectionProps = {
  enabled: boolean
  hasPassword: boolean
  onStatusChange: (enabled: boolean) => void
}

type SetupData = {
  secret: string
  otpauth_uri: string
  qr_data_uri: string
}

export default function TwoFactorSection({
  enabled,
  hasPassword,
  onStatusChange,
}: TwoFactorSectionProps) {
  const { t } = useI18n()

  const [setupData, setSetupData] = useState<SetupData | null>(null)
  const [setupCode, setSetupCode] = useState('')
  const [copied, setCopied] = useState(false)

  const [showDisable, setShowDisable] = useState(false)
  const [disablePassword, setDisablePassword] = useState('')
  const [disableCode, setDisableCode] = useState('')

  const [busy, setBusy] = useState<null | 'setup' | 'verify' | 'disable'>(null)
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const startSetup = async () => {
    setMsg(null)
    setBusy('setup')
    try {
      const res = await api('/auth/2fa/setup', { method: 'POST' })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) {
        setMsg({ type: 'err', text: apiError(body, t('Could not start 2FA setup.')) })
        return
      }
      setSetupData(body)
      setSetupCode('')
    } catch {
      setMsg({ type: 'err', text: t('server down try later') })
    } finally {
      setBusy(null)
    }
  }

  const confirmSetup = async (e: FormEvent) => {
    e.preventDefault()
    setMsg(null)
    const cleaned = setupCode.replace(/\s+/g, '')
    if (!/^\d{6}$/.test(cleaned)) {
      setMsg({ type: 'err', text: t('Enter the 6-digit code from your authenticator app.') })
      return
    }
    setBusy('verify')
    try {
      const res = await api('/auth/2fa/verify-setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: cleaned }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) {
        setMsg({ type: 'err', text: apiError(body, t('Invalid verification code.')) })
        return
      }
      setSetupData(null)
      setSetupCode('')
      onStatusChange(true)
      setMsg({ type: 'ok', text: t('Two-factor authentication is now enabled.') })
    } catch {
      setMsg({ type: 'err', text: t('server down try later') })
    } finally {
      setBusy(null)
    }
  }

  const handleDisable = async (e: FormEvent) => {
    e.preventDefault()
    setMsg(null)
    const cleaned = disableCode.replace(/\s+/g, '')
    if (!/^\d{6}$/.test(cleaned)) {
      setMsg({ type: 'err', text: t('Enter the 6-digit code from your authenticator app.') })
      return
    }
    setBusy('disable')
    try {
      const payload: { code: string; password?: string } = { code: cleaned }
      if (hasPassword) payload.password = disablePassword

      const res = await api('/auth/2fa/disable', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) {
        setMsg({ type: 'err', text: apiError(body, t('Could not disable 2FA.')) })
        return
      }
      if (typeof body.access_token === 'string') {
        setAccessToken(body.access_token)
      }
      setShowDisable(false)
      setDisablePassword('')
      setDisableCode('')
      onStatusChange(false)
      setMsg({ type: 'ok', text: t('Two-factor authentication has been disabled.') })
    } catch {
      setMsg({ type: 'err', text: t('server down try later') })
    } finally {
      setBusy(null)
    }
  }

  const copySecret = async () => {
    if (!setupData?.secret) return
    try {
      await navigator.clipboard.writeText(setupData.secret)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      /* clipboard blocked */
    }
  }

  return (
    <section className="bg-[#161820] border border-[#242834] rounded-2xl p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-base font-medium text-white">
            {t('Two-Factor Authentication (2FA)')}
          </h2>
          <p className="text-xs text-gray-400">
            {t('Protect your account with a 6-digit code from an authenticator app (Google Authenticator, Authy, 1Password).')}
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
            enabled
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
              : 'bg-[#1C1D26] text-gray-400 border-[#2A2B35]'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${enabled ? 'bg-emerald-500' : 'bg-gray-500'}`}
            aria-hidden="true"
          />
          {enabled ? t('Enabled') : t('Disabled')}
        </span>
      </div>

      {msg && (
        <div
          className={`text-xs rounded-lg px-3 py-2 border ${
            msg.type === 'ok'
              ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
              : 'text-red-400 bg-red-500/10 border-red-500/30'
          }`}
        >
          {msg.text}
        </div>
      )}

      {/* Disabled state — Start setup */}
      {!enabled && !setupData && (
        <div>
          <button
            type="button"
            disabled={busy === 'setup'}
            onClick={startSetup}
            className="px-4 py-2 rounded-lg text-xs font-medium bg-[#6366f1] hover:bg-[#5254e0] text-white transition-colors cursor-pointer disabled:opacity-50"
          >
            {busy === 'setup' ? t('Generating QR code...') : t('Enable 2FA')}
          </button>
        </div>
      )}

      {/* Setup step — QR + Secret + Verify 6-digit code */}
      {!enabled && setupData && (
        <div className="space-y-5 pt-2 border-t border-[#242834]">
          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div className="bg-white p-3 rounded-xl shrink-0">
              <img
                src={setupData.qr_data_uri}
                alt={t('2FA QR Code')}
                className="w-40 h-40 block"
              />
            </div>

            <div className="space-y-2.5 min-w-0 flex-1">
              <p className="text-xs text-gray-300 leading-relaxed">
                {t('1. Scan this QR code with your authenticator app, or enter the setup key manually:')}
              </p>
              <div className="flex items-center gap-2">
                <code
                  dir="ltr"
                  className="px-3 py-1.5 rounded-md bg-[#0E0F13] border border-[#2A2B35] text-xs text-indigo-300 font-mono break-all select-all"
                >
                  {setupData.secret}
                </code>
                <button
                  type="button"
                  onClick={copySecret}
                  className="shrink-0 px-2.5 py-1.5 rounded-md bg-[#1E202B] hover:bg-[#2A2D3D] border border-[#2F3242] text-xs text-gray-200 cursor-pointer"
                >
                  {copied ? t('Copied') : t('Copy')}
                </button>
              </div>
              <p className="text-xs text-gray-400">
                {t('2. Enter the 6-digit code generated by your app below to activate 2FA.')}
              </p>
            </div>
          </div>

          <form onSubmit={confirmSetup} className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[180px]">
              <label htmlFor="totp-setup-code" className="block text-xs text-gray-300 mb-1.5">
                {t('Verification code')}
              </label>
              <input
                id="totp-setup-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="123456"
                value={setupCode}
                onChange={(e) => setSetupCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                dir="ltr"
                className="w-full px-3.5 py-2 rounded-lg bg-[#0E0F13] border border-[#2A2B35] text-sm tracking-[0.25em] font-mono text-white placeholder-gray-600 focus:outline-none focus:border-[#6366f1]"
              />
            </div>

            <button
              type="submit"
              disabled={busy === 'verify' || setupCode.length !== 6}
              className="px-4 py-2 rounded-lg text-xs font-medium bg-[#6366f1] hover:bg-[#5254e0] text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              {busy === 'verify' ? t('Verifying...') : t('Verify & Activate')}
            </button>

            <button
              type="button"
              onClick={() => {
                setSetupData(null)
                setSetupCode('')
                setMsg(null)
              }}
              className="px-3.5 py-2 rounded-lg text-xs font-medium text-gray-400 hover:text-gray-200 border border-[#2A2B35] cursor-pointer"
            >
              {t('Cancel')}
            </button>
          </form>
        </div>
      )}

      {/* Enabled state — Disable flow */}
      {enabled && !showDisable && (
        <div>
          <button
            type="button"
            onClick={() => {
              setShowDisable(true)
              setMsg(null)
            }}
            className="px-4 py-2 rounded-lg text-xs font-medium bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 transition-colors cursor-pointer"
          >
            {t('Disable 2FA')}
          </button>
        </div>
      )}

      {enabled && showDisable && (
        <form onSubmit={handleDisable} className="space-y-4 pt-2 border-t border-[#242834]">
          <p className="text-xs text-gray-400">
            {hasPassword
              ? t('Confirm your current password and enter a 6-digit code from your authenticator app to disable 2FA.')
              : t('Enter a 6-digit code from your authenticator app to disable 2FA.')}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {hasPassword && (
              <div>
                <label htmlFor="totp-disable-password" className="block text-xs text-gray-300 mb-1.5">
                  {t('Current password')}
                </label>
                <PasswordInput
                  id="totp-disable-password"
                  autoComplete="current-password"
                  value={disablePassword}
                  onChange={(e) => setDisablePassword(e.target.value)}
                  required
                  className="w-full px-3.5 py-2 rounded-lg bg-[#0E0F13] border border-[#2A2B35] text-sm text-white placeholder-gray-600 focus:outline-none focus:border-[#6366f1]"
                />
              </div>
            )}

            <div>
              <label htmlFor="totp-disable-code" className="block text-xs text-gray-300 mb-1.5">
                {t('6-digit authenticator code')}
              </label>
              <input
                id="totp-disable-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="123456"
                value={disableCode}
                onChange={(e) => setDisableCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                dir="ltr"
                required
                className="w-full px-3.5 py-2 rounded-lg bg-[#0E0F13] border border-[#2A2B35] text-sm tracking-[0.25em] font-mono text-white placeholder-gray-600 focus:outline-none focus:border-[#6366f1]"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={busy === 'disable' || disableCode.length !== 6}
              className="px-4 py-2 rounded-lg text-xs font-medium bg-red-600 hover:bg-red-500 text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              {busy === 'disable' ? t('Disabling...') : t('Confirm Disable')}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowDisable(false)
                setDisablePassword('')
                setDisableCode('')
                setMsg(null)
              }}
              className="px-3.5 py-2 rounded-lg text-xs font-medium text-gray-400 hover:text-gray-200 border border-[#2A2B35] cursor-pointer"
            >
              {t('Cancel')}
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
