// ── NEW FILE: frontend/src/pages/SettingsPage.tsx
// ── CHANGED: abrami's pages/setting.tsx ported onto our hash router + shell.
//    * react-router <Link>/useNavigate -> navigate()
//    * user seeded from the shared auth store; page renders inside our App shell
//    * same endpoints: PATCH /auth/me, /auth/change-password, /auth/avatar, /auth/delete
import { useState, useEffect, type FormEvent } from 'react'
import { apiError } from '../api/functions'
import { api, useAuth, setAccessToken, setCurrentUser, type AuthUser } from '../api/api'
import { navigate } from '../router'

export default function SettingsPage()
{
    const authUser = useAuth()
    const [user, setUser] = useState<AuthUser | null>(null)

    const [newUsername, setNewUsername] = useState('')
    const [currentPassword, setCurrentPassword] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [deletePassword, setDeletePassword] = useState('')

    const [usernameMsg, setUsernameMsg] = useState<{ type: 'ok' | 'err'; text: string} | null>(null)
    const [passwordMsg, setPasswordMsg] = useState<{ type: 'ok' | 'err'; text: string} | null>(null)
    const [deleteMsg, setDeleteMsg] = useState<{ type: 'ok' | 'err'; text: string} | null>(null)
    const [busy, setBusy] = useState<null | 'username' | 'password' | 'delete' | 'avatar'>(null)

    const [avatarFile, setAvatarFile] = useState<File | null>(null)
    const [avatarMsg, setAvatarMsg] = useState<{type:'ok' | 'err'; text: string} | null>(null)

    useEffect(() => {
        if (!authUser) {
            navigate('/login')
            return
        }
        setUser(authUser)
        setNewUsername(authUser.username)
    }, [authUser])

    const changeUsername = async (e: FormEvent) =>
    {
        e.preventDefault()
        setUsernameMsg(null)
        setBusy('username')
        try
        {
            const res = await api('/auth/me', {
                method: 'PATCH',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({ username: newUsername })
            })
            const body = await res.json().catch(() => ({}))
            if (!res.ok)
            {
                setUsernameMsg({type: 'err', text: apiError(body, 'Update failed.')});
                return
            }
            setUser(body)
            setCurrentUser(body)
            setUsernameMsg({ type: 'ok', text: 'Username updated.'})
        }
        catch
        {
            setUsernameMsg({type: 'err', text: 'Server down, try later.'})
        }
        finally
        {
            setBusy(null)
        }
    }

    const changePassword = async (e: FormEvent) =>
    {
        e.preventDefault()
        setPasswordMsg(null)
        if (newPassword !== confirmPassword)
        {
            setPasswordMsg({type: 'err', text: 'Passwords do not match.'})
            return
        }
        setBusy('password')
        try
        {
            const res = await api('/auth/change-password', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({ c_password: currentPassword, n_password: newPassword })
            })
            const body = await res.json().catch(() => ({}))
            if (!res.ok)
            {
                setPasswordMsg({type: 'err', text: apiError(body, 'Password update failed.')});
                return
            }
            setAccessToken(body.access_token)
            setPasswordMsg({type: 'ok', text: 'Password has been updated.'})
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
        }
        catch
        {
            setPasswordMsg({type: 'err', text: 'Server down, try later.'})
        }
        finally
        {
            setBusy(null)
        }
    }

    const deleteAccount = async (e: FormEvent) =>
    {
        e.preventDefault()
        setDeleteMsg(null)
        if (!window.confirm('Permanently delete your account? This cannot be undone.'))
        {
            return
        }
        setBusy('delete')
        try
        {
            const res = await api('/auth/delete', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({ password: deletePassword })
            })
            const body = await res.json().catch(() => ({}))
            if (!res.ok)
            {
                setDeleteMsg({type: 'err', text: apiError(body, 'Delete failed.')});
                return
            }
            setAccessToken(null)
            setCurrentUser(null)
            navigate('/login')
        }
        catch
        {
            setDeleteMsg({type: 'err', text: 'Server down, try later.'})
        }
        finally
        {
            setBusy(null)
        }
    }

    const uploadAvatar = async (e: FormEvent) => {
      e.preventDefault()
      if (!avatarFile)
        return
      setAvatarMsg(null)
      setBusy('avatar')

      const formData = new FormData()
      formData.append('file', avatarFile)

      try{
        const res = await api('/auth/avatar', {method: 'POST', body: formData})
        const body = await res.json().catch(() => ({}))
        if (!res.ok)
        {
          setAvatarMsg({type: 'err', text: apiError(body, 'Upload failed.')})
          return
        }
        setUser(prev => prev ? { ...prev, avatar_url: body.avatar_url} : prev)
        setCurrentUser({ ...user!, avatar_url: body.avatar_url})
        setAvatarFile(null)
        setAvatarMsg({type: 'ok', text: 'Avatar updated.'})
      }
      catch
      {
        setAvatarMsg({type: 'err', text: 'Server down.'})
      }
      finally
      {
        setBusy(null)
      }
    }

    if (!user)
        return <div className="mx-auto max-w-2xl py-16 text-center text-[#9E9EA7]">Loading...</div>

    const initials = user.username.substring(0,2).toUpperCase()

    return (
      <section className="mx-auto max-w-2xl py-8 space-y-6">

        <header className="space-y-1">
          <p className="text-[10px] tracking-[0.16em] uppercase font-semibold text-[#5D5E6B]">
            Account / <button type="button" onClick={() => navigate('/profile')} className="hover:text-[#9E9EA7]">Public profile</button>
          </p>
          <h1 className="font-['Newsreader', Georgia, serif] text-3xl sm:text-[34px] font-normal tracking-tight text-[#F4F4F7] pt-1">
            Settings
          </h1>
          <p className="text-xs sm:text-[13px] text-[#9E9EA7] pt-0.5">
            Manage your account, security, and preferences.
          </p>
        </header>

        <div className="bg-[#14151C] border border-[#2A2B35] rounded-xl p-6 sm:p-7 space-y-8 shadow-xl">

          {/* Avatar row */}
          <div className="pb-4 border-b border-[#2A2B35]">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-[#1A1B22] border border-[#2A2B35] flex items-center justify-center text-lg font-normal text-[#F4F4F7] overflow-hidden shrink-0">
                {user.avatar_url ? (
                  <img src={user.avatar_url} alt={user.username} className="w-full h-full object-cover" />
                ) : (
                  initials
                )}
              </div>
              <div className="space-y-1 flex-1 min-w-0">
                <h2 className="text-xs font-medium text-[#F4F4F7]">Profile picture</h2>
                <p className="text-[11px] text-[#5D5E6B] truncate">{user.email}</p>
              </div>
            </div>
            <form onSubmit={uploadAvatar} className="flex items-center gap-3 mt-3">
              <input
                type="file"
                accept="image/png,image/jpeg"
                onChange={(e) => setAvatarFile(e.target.files?.[0] ?? null)}
                className="flex-1 text-[11px] text-[#9E9EA7] file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-[11px] file:font-medium file:bg-[#1A1B22] file:text-[#F4F4F7] hover:file:bg-[#272b38] file:cursor-pointer"
              />
              <button
                type="submit"
                disabled={!avatarFile || busy !== null}
                className="px-3 py-1.5 rounded-md bg-[#6C63FF] hover:bg-[#7F77FF] text-white text-xs font-medium disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
              >
                {busy === 'avatar' ? 'Uploading...' : 'Upload'}
              </button>
            </form>
            {avatarMsg && (
              <p className={`text-[11px] mt-2 ${avatarMsg.type === 'ok' ? 'text-green-400' : 'text-[#ea5a65]'}`}>
                {avatarMsg.text}
              </p>
            )}
          </div>

          {/* Username section */}
          <form onSubmit={changeUsername} className="space-y-3">
            <div>
              <h3 className="text-sm font-medium text-[#F4F4F7] mb-1">Username</h3>
              <p className="text-[11px] text-[#5D5E6B] mb-3">3–20 characters. This is your public handle.</p>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="text"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                required minLength={3} maxLength={20}
                className="flex-1 bg-[#1A1B22] text-xs text-[#F4F4F7] border border-[#2A2B35] rounded-md px-3.5 py-2.5 focus:outline-none focus:border-[#6C63FF] focus:ring-1 focus:ring-[#6C63FF] transition-colors"
              />
              <button type="submit" disabled={busy !== null || newUsername === user.username}
                className="px-4 py-2 rounded-md bg-[#6C63FF] hover:bg-[#7F77FF] text-white text-xs font-medium disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
                {busy === 'username' ? 'Saving...' : 'Save'}
              </button>
            </div>
            {usernameMsg && (
              <p className={`text-[11px] ${usernameMsg.type === 'ok' ? 'text-green-400' : 'text-[#ea5a65]'}`}>
                {usernameMsg.text}
              </p>
            )}
          </form>

          <div className="border-t border-[#2A2B35]"></div>

          {/* Password section */}
          <form onSubmit={changePassword} className="space-y-3">
            <div>
              <h3 className="text-sm font-medium text-[#F4F4F7] mb-1">Password</h3>
              <p className="text-[11px] text-[#5D5E6B] mb-3">Changing your password logs out all other devices.</p>
            </div>
            <input
              type="password"
              placeholder="Current password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required minLength={8} autoComplete="current-password"
              className="w-full bg-[#1A1B22] text-xs text-[#F4F4F7] placeholder-[#5D5E6B] border border-[#2A2B35] rounded-md px-3.5 py-2.5 focus:outline-none focus:border-[#6C63FF] focus:ring-1 focus:ring-[#6C63FF] transition-colors"
            />
            <input
              type="password"
              placeholder="New password (min 8 characters)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required minLength={8} autoComplete="new-password"
              className="w-full bg-[#1A1B22] text-xs text-[#F4F4F7] placeholder-[#5D5E6B] border border-[#2A2B35] rounded-md px-3.5 py-2.5 focus:outline-none focus:border-[#6C63FF] focus:ring-1 focus:ring-[#6C63FF] transition-colors"
            />
            <input
              type="password"
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required minLength={8} autoComplete="new-password"
              className="w-full bg-[#1A1B22] text-xs text-[#F4F4F7] placeholder-[#5D5E6B] border border-[#2A2B35] rounded-md px-3.5 py-2.5 focus:outline-none focus:border-[#6C63FF] focus:ring-1 focus:ring-[#6C63FF] transition-colors"
            />
            <div className="flex items-center justify-between pt-1">
              <div className="text-[11px]">
                {passwordMsg && (
                  <span className={passwordMsg.type === 'ok' ? 'text-green-400' : 'text-[#ea5a65]'}>{passwordMsg.text}</span>
                )}
              </div>
              <button type="submit" disabled={busy !== null}
                className="px-4 py-2 rounded-md bg-[#6C63FF] hover:bg-[#7F77FF] text-white text-xs font-medium disabled:opacity-40 transition-colors">
                {busy === 'password' ? 'Updating...' : 'Change password'}
              </button>
            </div>
          </form>
        </div>

        {/* Danger zone */}
        <div className="bg-[#14151C] border border-[#ea5a65]/30 rounded-xl p-6 sm:p-7 space-y-4 shadow-xl">
          <div>
            <h3 className="text-sm font-medium text-[#ea5a65] mb-1">Delete account</h3>
            <p className="text-[11px] text-[#5D5E6B]">Permanently removes your account, all posts, and pending resets. This cannot be undone.</p>
          </div>
          <form onSubmit={deleteAccount} className="flex items-center gap-3">
            <input
              type="password"
              placeholder="Confirm with your password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              required minLength={8}
              className="flex-1 bg-[#1A1B22] text-xs text-[#F4F4F7] placeholder-[#5D5E6B] border border-[#2A2B35] rounded-md px-3.5 py-2.5 focus:outline-none focus:border-[#ea5a65] focus:ring-1 focus:ring-[#ea5a65] transition-colors"
            />
            <button type="submit" disabled={busy !== null}
              className="px-4 py-2 rounded-md bg-[#b3323d] hover:bg-[#c73a46] text-white text-xs font-medium disabled:opacity-40 transition-colors">
              {busy === 'delete' ? 'Deleting...' : 'Delete'}
            </button>
          </form>
          {deleteMsg && (
            <p className={`text-[11px] ${deleteMsg.type === 'ok' ? 'text-green-400' : 'text-[#ea5a65]'}`}>
              {deleteMsg.text}
            </p>
          )}
        </div>

      </section>
    )
}
