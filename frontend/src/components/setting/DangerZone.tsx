import type { FormEvent } from 'react'
import { useI18n } from '../../i18n'

const dangerInputBase =
  'bg-[#12141a] text-xs text-gray-200 placeholder-gray-500 border border-[#232733] rounded-md px-3.5 py-2.5 focus:outline-none focus:border-[#ea5a65] focus:ring-1 focus:ring-[#ea5a65] transition-colors'

type Props = {
  deleteConf: string
  deleteMsg: { type: 'ok' | 'err'; text: string } | null
  busy: null | 'username' | 'password' | 'delete' | 'avatar'
  setDeleteConf: (value: string) => void
  deleteAccount: (e: FormEvent) => void
}

export default function DangerZone({
  deleteConf,
  deleteMsg,
  busy,
  setDeleteConf,
  deleteAccount,
}: Props) {
  const { t } = useI18n()
  return (
    <div className="bg-[#101217] border border-[#ea5a65]/30 rounded-xl p-6 sm:p-7 space-y-4 shadow-xl">
      <div>
        <h3 className="text-sm font-medium text-[#ea5a65] mb-1">{t('Delete Account')}</h3>
        <strong className="text-[11px] text-gray-500">
          {t('Permanently removes your account, all posts, and pending resets. This cannot be undone.')}
        </strong>
        <p className="text-[11px] text-gray-500 mt-1"> {t('Type "Delete Account" in the box below and then confirm to delete your account.')}
        </p>
      </div>

      <form onSubmit={deleteAccount} className="flex flex-col sm:flex-row sm:items-center gap-3">
        <input
          type="text"
          value={deleteConf}
          onChange={(e) => setDeleteConf(e.target.value)}
          required
          // minLength={8}
          pattern="Delete Account"
          autoComplete="off"
          wrapperClassName="flex-1 min-w-0 w-full"
          className={`flex-1 ${dangerInputBase}`}
        />
        <button
          type="submit"
          disabled={busy !== null || deleteConf !== 'Delete Account'}
          className="px-4 py-2 rounded-md bg-[#b3323d] hover:bg-[#c73a46] text-white text-xs font-medium disabled:opacity-40 transition-colors shrink-0 self-start sm:self-auto"
          >
          {busy === 'delete' ? t('Deleting...') : t('Delete')}
        </button>
      </form>

      {deleteMsg && (
        <p className={`text-[11px] ${deleteMsg.type === 'ok' ? 'text-green-400' : 'text-[#ea5a65]'}`}>
          {deleteMsg.text}
        </p>
      )}
    </div>
  )
}