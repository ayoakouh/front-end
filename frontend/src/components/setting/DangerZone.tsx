import { useEffect, useState, type FormEvent } from 'react'
import { useI18n } from '../../i18n'

const dangerInputBase =
  'w-full bg-bg-base text-xs text-text-primary placeholder-text-muted border border-border-subtle rounded-lg px-3.5 py-2.5 focus:outline-none focus:border-[#ea5a65] focus:ring-1 focus:ring-[#ea5a65] transition-colors'

type Props = {
  userEmail: string
  totpEnabled: boolean
  deleteConf: string
  deleteCode: string
  deleteMsg: { type: 'ok' | 'err'; text: string } | null
  busy: null | 'username' | 'password' | 'delete' | 'delete-code' | 'avatar' | 'bio'
  setDeleteConf: (value: string) => void
  setDeleteCode: (value: string) => void
  setDeleteMsg: (value: { type: 'ok' | 'err'; text: string } | null) => void
  sendDeleteCode: () => Promise<boolean>
  deleteAccount: (e: FormEvent) => Promise<void>
}

export default function DangerZone({
  userEmail,
  totpEnabled,
  deleteConf,
  deleteCode,
  deleteMsg,
  busy,
  setDeleteConf,
  setDeleteCode,
  setDeleteMsg,
  sendDeleteCode,
  deleteAccount,
}: Props) {
  const { t } = useI18n()
  const [modalOpen, setModalOpen] = useState(false)
  const [codeSent, setCodeSent] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [cooldown])

  useEffect(() => {
    if (!modalOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && busy !== 'delete') {
        setModalOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [modalOpen, busy])

  const openModal = () => {
    setDeleteConf('')
    setDeleteCode('')
    setDeleteMsg(null)
    setModalOpen(true)
  }

  const closeModal = () => {
    if (busy === 'delete') return
    setModalOpen(false)
    setDeleteConf('')
    setDeleteCode('')
    setDeleteMsg(null)
  }

  const handleSendCode = async () => {
    const ok = await sendDeleteCode()
    if (ok) {
      setCodeSent(true)
      setCooldown(60)
    }
  }

  const canSubmit =
    busy === null &&
    deleteConf === 'Delete Account' &&
    /^\d{6}$/.test(deleteCode)

  return (
    <>
      <div className="bg-bg-surface border border-[#ea5a65]/30 rounded-xl p-6 sm:p-7 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#ea5a65]/10 border border-[#ea5a65]/25 flex items-center justify-center shrink-0 mt-0.5">
              <svg
                className="w-4 h-4 text-[#ea5a65]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-medium text-[#ea5a65] mb-1">{t('Delete Account')}</h3>
              <p className="text-xs text-text-secondary leading-relaxed">
                {t('Permanently removes your account, all posts, and pending resets. This cannot be undone.')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openModal}
            disabled={busy !== null}
            className="px-4 py-2 rounded-lg bg-[#ea5a65]/12 hover:bg-[#ea5a65]/20 text-[#ea5a65] border border-[#ea5a65]/35 text-xs font-medium transition-colors shrink-0 self-start sm:self-center cursor-pointer disabled:opacity-40"
          >
            {t('Delete Account')}
          </button>
        </div>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal()
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-account-modal-title"
            className="w-full max-w-md bg-bg-surface border border-[#ea5a65]/35 rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="h-1 w-full bg-gradient-to-r from-[#ea5a65] via-[#b3323d] to-[#ea5a65]" />

            <div className="p-6 space-y-5">
              {/* Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#ea5a65]/15 border border-[#ea5a65]/30 flex items-center justify-center shrink-0">
                    <svg
                      className="w-5 h-5 text-[#ea5a65]"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                      <line x1="12" y1="9" x2="12" y2="13" />
                      <line x1="12" y1="17" x2="12.01" y2="17" />
                    </svg>
                  </div>
                  <div>
                    <h2
                      id="delete-account-modal-title"
                      className="text-base font-semibold text-text-primary"
                    >
                      {t('Confirm Account Deletion')}
                    </h2>
                    <p className="text-[11px] text-text-secondary mt-0.5">
                      {t('This action is permanent and cannot be undone.')}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={busy === 'delete'}
                  aria-label={t('Cancel')}
                  className="text-text-muted hover:text-text-primary p-1 rounded-md transition-colors cursor-pointer disabled:opacity-40"
                >
                  <svg
                    className="w-4 h-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>

              {/* Warning callout */}
              <div className="rounded-xl bg-[#ea5a65]/8 border border-[#ea5a65]/25 p-3.5 text-xs text-red-700 dark:text-[#f4a5ab] leading-relaxed">
                {t('All of your profile data, posts, messages, and active sessions will be permanently erased immediately.')}
              </div>

              <form onSubmit={deleteAccount} className="space-y-4">
                {/* Step 1: Confirmation phrase */}
                <div className="space-y-1.5">
                  <label htmlFor="delete-confirm-phrase" className="block text-xs text-text-light">
                    {t('Type "Delete Account" to confirm')}
                  </label>
                  <input
                    id="delete-confirm-phrase"
                    type="text"
                    value={deleteConf}
                    onChange={(e) => setDeleteConf(e.target.value)}
                    placeholder="Delete Account"
                    required
                    pattern="Delete Account"
                    autoComplete="off"
                    className={dangerInputBase}
                  />
                </div>

                {/* Step 2: Second-factor verification (TOTP or Email code) */}
                {totpEnabled ? (
                  <div className="space-y-2 rounded-xl bg-bg-surface border border-border-subtle p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="delete-2fa-code" className="text-xs font-medium text-text-primary">
                        {t('6-digit authenticator code')}
                      </label>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                        2FA
                      </span>
                    </div>
                    <p className="text-[11px] text-text-secondary">
                      {t('Enter the 6-digit code from your authenticator app to authorize deletion.')}
                    </p>
                    <input
                      id="delete-2fa-code"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      placeholder="123456"
                      value={deleteCode}
                      onChange={(e) => setDeleteCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      dir="ltr"
                      required
                      className={`${dangerInputBase} text-sm tracking-[0.25em] font-mono`}
                    />
                  </div>
                ) : (
                  <div className="space-y-3 rounded-xl bg-bg-surface border border-border-subtle p-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-text-primary">
                          {t('Email verification code')}
                        </p>
                        <p className="text-[11px] text-text-secondary mt-0.5 break-all">
                          {t('Send a 6-digit verification code to')}{' '}
                          <span className="text-text-primary font-medium">{userEmail}</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleSendCode}
                        disabled={busy !== null || cooldown > 0}
                        className="shrink-0 px-3 py-1.5 rounded-lg text-[11px] font-medium bg-bg-elevated hover:bg-bg-elevated border border-border-subtle text-text-primary transition-colors cursor-pointer disabled:opacity-40"
                      >
                        {busy === 'delete-code'
                          ? t('Sending...')
                          : cooldown > 0
                            ? `${t('Resend in')} ${cooldown}s`
                            : codeSent
                              ? t('Resend code')
                              : t('Send code')}
                      </button>
                    </div>

                    <div>
                      <label htmlFor="delete-email-code" className="block text-[11px] text-text-secondary mb-1.5">
                        {t('Enter the 6-digit code sent to your email')}
                      </label>
                      <input
                        id="delete-email-code"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        placeholder="123456"
                        value={deleteCode}
                        onChange={(e) => setDeleteCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        dir="ltr"
                        required
                        className={`${dangerInputBase} text-sm tracking-[0.25em] font-mono`}
                      />
                    </div>
                  </div>
                )}

                {/* Status / Error banner */}
                {deleteMsg && (
                  <div
                    className={`text-xs rounded-lg px-3 py-2 border ${
                      deleteMsg.type === 'ok'
                        ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
                        : 'text-[#ea5a65] bg-[#ea5a65]/10 border-[#ea5a65]/30'
                    }`}
                  >
                    {deleteMsg.text}
                  </div>
                )}

                {/* Actions */}
                <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border-subtle">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={busy === 'delete'}
                    className="px-4 py-2 rounded-lg text-xs font-medium text-text-light hover:text-text-primary border border-border-subtle hover:bg-bg-elevated transition-colors cursor-pointer disabled:opacity-40"
                  >
                    {t('Cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={!canSubmit}
                    className="px-4 py-2 rounded-lg bg-[#b3323d] hover:bg-[#c73a46] text-white text-xs font-medium disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    {busy === 'delete' ? t('Deleting...') : t('Permanently Delete')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
