import { useRef, useState, type FormEvent } from 'react'
import { useI18n } from '../../i18n'
import PasswordInput from '../ui/PasswordInput'

type Props = {
  user: {
    id: number
    username: string
    email: string
    avatar_url: string | null
    bio: string | null
  }
  newUsername: string
  newBio: string
  currentPassword: string
  newPassword: string
  confirmPassword: string
  usernameMsg: { type: 'ok' | 'err'; text: string } | null
  bioMsg: { type: 'ok' | 'err'; text: string } | null
  passwordMsg: { type: 'ok' | 'err'; text: string } | null
  avatarMsg: { type: 'ok' | 'err'; text: string } | null
  busy: null | 'username' | 'bio' | 'password' | 'delete' | 'delete-code' | 'avatar'
  setNewUsername: (value: string) => void
  setNewBio: (value: string) => void
  setCurrentPassword: (value: string) => void
  setNewPassword: (value: string) => void
  setConfirmPassword: (value: string) => void
  changeUsername: (e: FormEvent) => void
  changeBio: (e: FormEvent) => void
  changePassword: (e: FormEvent) => void
  uploadAvatar: (file: File) => void
}

const inputBase =
  'bg-[#12141a] text-xs text-gray-200 placeholder-gray-500 border border-[#232733] rounded-md px-3.5 py-2.5 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors'

export default function AccountSection({
  user,
  newUsername,
  newBio,
  currentPassword,
  newPassword,
  confirmPassword,
  usernameMsg,
  bioMsg,
  passwordMsg,
  avatarMsg,
  busy,
  setNewUsername,
  setNewBio,
  setCurrentPassword,
  setNewPassword,
  setConfirmPassword,
  changeUsername,
  changeBio,
  changePassword,
  uploadAvatar,
}: Props) {
  const { t } = useI18n()
  const [showNewPassword, setShowNewPassword] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const initials = user.username.substring(0, 2).toUpperCase()

  return (
    <div className="bg-[#101217] border border-[#1d202b] rounded-xl p-6 sm:p-7 space-y-8 shadow-xl">
      {/* Avatar row */}
      <div className="pb-4 border-b border-[#1c1f2a]">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-[#1b1e28] border border-[#272b38] flex items-center justify-center text-lg font-normal text-gray-200 overflow-hidden shrink-0">
            {user.avatar_url ? (
              <img src={user.avatar_url} alt={user.username} className="w-full h-full object-cover" />
            ) : (
              initials
            )}
          </div>
          <div className="space-y-1 flex-1 min-w-0">
            <h2 className="text-xs font-medium text-gray-200">{t('Profile picture')}</h2>
            <p className="text-[11px] text-gray-500 truncate">{user.email}</p>
          </div>
        </div>

        <div className="flex items-center gap-3 mt-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file && busy === null) uploadAvatar(file)
            }}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={busy !== null}
            className="px-3 py-1.5 rounded-md bg-[#1e212b] hover:bg-[#272b38] text-gray-200 text-xs font-medium disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
          >
            {busy === 'avatar' ? t('Uploading...') : t('Upload photo')}
          </button>
        </div>

        {avatarMsg && (
          <p className={`text-[11px] mt-2 ${avatarMsg.type === 'ok' ? 'text-green-400' : 'text-[#ea5a65]'}`}>
            {avatarMsg.text}
          </p>
        )}
      </div>

      {/* Username */}
      <form onSubmit={changeUsername} className="space-y-3">
        <div>
          <h3 className="text-sm font-medium text-white mb-1">{t('Username')}</h3>
          <p className="text-[11px] text-gray-500 mb-3">{t('3–20 characters. This is your public handle.')}</p>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <input
            type="text"
            value={newUsername}
            onChange={(e) => setNewUsername(e.target.value)}
            required
            minLength={3}
            maxLength={20}
            className={`flex-1 min-w-0 w-full ${inputBase}`}
          />
          <button
            type="submit"
            disabled={busy !== null || newUsername === user.username}
            className="px-4 py-2 rounded-md bg-[#5552f6] hover:bg-[#4743eb] text-white text-xs font-medium disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0 self-start sm:self-auto"
          >
            {busy === 'username' ? t('Saving...') : t('Save')}
          </button>
        </div>
        {usernameMsg && (
          <p className={`text-[11px] ${usernameMsg.type === 'ok' ? 'text-green-400' : 'text-[#ea5a65]'}`}>
            {usernameMsg.text}
          </p>
        )}
      </form>

      <div className="border-t border-[#1c1f2a]" />

      {/* Bio */}
      <form onSubmit={changeBio} className="space-y-3">
        <div>
          <h3 className="text-sm font-medium text-white mb-1">{t('Bio')}</h3>
          <p className="text-[11px] text-gray-500 mb-3">{t('Up to 300 characters. Shown on your public profile.')}</p>
        </div>
        <textarea
          value={newBio}
          onChange={(e) => setNewBio(e.target.value)}
          maxLength={300}
          rows={3}
          placeholder={t('Tell others a bit about yourself...')}
          className={`w-full resize-y ${inputBase}`}
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] text-gray-500">{newBio.trim().length}/300</span>
          <button
            type="submit"
            disabled={busy !== null || newBio.trim() === (user.bio ?? '')}
            className="px-4 py-2 rounded-md bg-[#5552f6] hover:bg-[#4743eb] text-white text-xs font-medium disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {busy === 'bio' ? t('Saving...') : t('Save')}
          </button>
        </div>
        {bioMsg && (
          <p className={`text-[11px] ${bioMsg.type === 'ok' ? 'text-green-400' : 'text-[#ea5a65]'}`}>
            {bioMsg.text}
          </p>
        )}
      </form>

      <div className="border-t border-[#1c1f2a]" />

      {/* Password */}
      <form onSubmit={changePassword} className="space-y-3">
        <div>
          <h3 className="text-sm font-medium text-white mb-1">{t('Password')}</h3>
          <p className="text-[11px] text-gray-500 mb-3">{t('Changing your password logs out all other devices.')}</p>
        </div>
        <PasswordInput
          placeholder={t('Current password')}
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          required
          minLength={8}
          autoComplete="current-password"
          className={`w-full ${inputBase}`}
        />
        <PasswordInput
          placeholder={t('New password (min 8 characters)')}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
          minLength={8}
          autoComplete="new-password"
          visible={showNewPassword}
          onToggleVisibility={() => setShowNewPassword((prev) => !prev)}
          className={`w-full ${inputBase}`}
        />
        <PasswordInput
          placeholder={t('Confirm new password')}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
          minLength={8}
          autoComplete="new-password"
          visible={showNewPassword}
          onToggleVisibility={() => setShowNewPassword((prev) => !prev)}
          className={`w-full ${inputBase}`}
        />
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="text-[11px]">
            {passwordMsg && (
              <span className={passwordMsg.type === 'ok' ? 'text-green-400' : 'text-[#ea5a65]'}>
                {passwordMsg.text}
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={busy !== null}
            className="px-4 py-2 rounded-md bg-[#5552f6] hover:bg-[#4743eb] text-white text-xs font-medium disabled:opacity-40 transition-colors"
          >
            {busy === 'password' ? t('Updating...') : t('Change password')}
          </button>
        </div>
      </form>
    </div>
  )
}
