import {useState, useEffect, type FormEvent} from 'react'
import { Link, useNavigate} from 'react-router-dom'
import { apiError } from '../utils/functions'
import { api, setAccessToken} from '../utils/api'


type User = {id: number; username: string; email:string}

export default function Setting()
{
    const [user, setUser] = useState<User | null>(null)
    const [loading, setLoading] = useState(true)         
    const navigate = useNavigate()
    
    const [newUsername, setNewUsername] = useState('')
    const [currentPassword, setCurrentPassword] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [deletePassword, setDeletePassword] = useState('')

    const [usernameMsg, setUsernameMsg] = useState<{ type: 'ok' | 'err'; text: string} | null>(null)
    const [passwordMsg, setPasswordMsg] = useState<{ type: 'ok' | 'err'; text: string} | null>(null)
    const [deleteMsg, setDeleteMsg] = useState<{ type: 'ok' | 'err'; text: string} | null>(null)
    const [busy, setBusy] = useState<null | 'username' | 'password' | 'delete'>(null)

    useEffect(() => { api('/auth/me').then((res) => {
        if (res.status == 401)
        {
            navigate('/login');
            return null;
        }
        if (!res.ok)
            throw new Error('server')
        return res.json()
    }).then((data) => {
        if (data)
        {
            setUser(data);
            setNewUsername(data.username)
        }
    }).catch(() => navigate('/login')).finally(() => setLoading(false))
    }, [navigate])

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
                //credentials: 'include',
                body: JSON.stringify({ username: newUsername})
            })
            const body = await res.json().catch(() => ({}))
            if (!res.ok)
            {
                setUsernameMsg({type: 'err', text: apiError(body, 'Update failed.')});
                return
            }
            setUser(body)
            setUsernameMsg({ type: 'ok', text: 'Username updated.'})
        }
        catch
        {
            setUsernameMsg({type: 'err', text: 'server down try later'})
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
            setPasswordMsg({type: 'err', text: 'Password does not match '})
            return
        }
        setBusy('password')
        try
        {
            const res = await api('/auth/change-password', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
//                credentials: 'include',
                body: JSON.stringify({ c_password: currentPassword, n_password: newPassword})
            })
            const body = await res.json().catch(() => ({}))
            if (!res.ok)
            {
                setPasswordMsg({type: 'err', text: apiError(body, 'Password Update failed.')});
                return
            }
	    setAccessToken(body.access_token)
	    setPasswordMsg({type: 'ok', text: 'Password has beed updated'})
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
        }
        catch
        {
            setPasswordMsg({type: 'err', text: 'server down try later'})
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
                //credentials: 'include',
                body: JSON.stringify({  password: deletePassword})
            })
            const body = await res.json().catch(() => ({}))
            if (!res.ok)
            {
                setDeleteMsg({type: 'err', text: apiError(body, 'Delete failed.')});
                return
            }
	    setAccessToken(null)
            navigate('/login')
        }
        catch
        {
            setDeleteMsg({type: 'err', text: 'server down try later'})
        }
        finally
        {
            setBusy(null)
        }
    }

    if (loading)
        return <div className="min-h-screen bg-[#0b0c10] flex items-center justify-center text-gray-400">Loading...</div>
    
    if (!user)
        return null

    const initials = user.username.substring(0,2).toUpperCase()

    return (
        <div className="min-h-screen flex flex-col bg-[#0b0c10] text-[#e0e4ec] selection:bg-indigo-600 selection:text-white">

      {/* ───── Top Nav ───── */}
      <header className="h-16 w-full border-b border-[#1b1e28] bg-[#0b0c10] px-6 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-8 w-60">
          <Link to="/" className="font-bold text-xs sm:text-sm tracking-[0.2em] uppercase text-white hover:opacity-90 transition-opacity">
            FD / TRANSCENDENCE
          </Link>
        </div>
        <div className="flex-1 max-w-xl px-4">
          <div className="relative w-full">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M21 21l-4.35-4.35M16.65 11a5.65 5.65 0 11-11.3 0 5.65 5.65 0 0111.3 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
              </svg>
            </div>
            <input className="w-full bg-[#12141a] text-xs text-gray-200 placeholder-gray-500 rounded-md border border-[#232733] py-2 pl-9 pr-4 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
              placeholder="Search people, topics, and ideas" type="text" />
          </div>
        </div>
        <div className="flex items-center gap-5 justify-end">
          <Link to="/profile" className="h-8 w-8 rounded-full bg-[#1e2028] border border-[#2c303f] flex items-center justify-center text-[11px] font-medium text-gray-300 hover:border-gray-500 transition-colors" title={user.username}>
            {initials}
          </Link>
        </div>
      </header>

      {/* ───── Layout ───── */}
      <div className="flex-1 flex w-full">

        {/* Sidebar */}
        <aside className="w-56 shrink-0 border-r border-[#1b1e28] bg-[#0b0c10] py-6 px-3 min-h-[calc(100vh-4rem)]">
          <nav className="space-y-1">
            {[
              { label: 'Feed', href: '/profile', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
              { label: 'Explore', href: '#', icon: 'M12 21a9 9 0 100-18 9 9 0 000 18z' },
              { label: 'Connections', href: '#', icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z' },
              { label: 'Messages', href: '#', icon: 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z' },
              { label: 'Notifications', href: '#', icon: 'M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9' },
            ].map((item) => (
              <Link key={item.label} to={item.href}
                className="flex items-center gap-3.5 px-3 py-2.5 rounded-lg text-xs font-medium text-[#848c9e] hover:text-white hover:bg-[#14161f] transition-colors">
                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path d={item.icon} strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75"></path>
                </svg>
                {item.label}
              </Link>
            ))}
            <Link to="/settings"
              className="flex items-center gap-3.5 px-3 py-2.5 rounded-lg text-xs font-medium text-white bg-[#1e2230] shadow-sm">
              <svg className="w-4 h-4 text-indigo-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75"></path>
                <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75"></path>
              </svg>
              Settings
            </Link>
          </nav>
        </aside>

        {/* Main content */}
        <main className="flex-1 px-8 lg:px-14 py-8 overflow-y-auto">
          <div className="max-w-2xl mx-auto space-y-6">

            {/* Breadcrumb + title */}
            <header className="space-y-1">
              <p className="text-[10px] tracking-[0.16em] uppercase font-semibold text-gray-500">
                ACCOUNT / <Link to="/profile" className="hover:text-gray-300">PUBLIC PROFILE</Link>
              </p>
              <h1 className="text-3xl sm:text-[34px] font-normal tracking-tight text-white font-serif pt-1">
                Settings
              </h1>
              <p className="text-xs sm:text-[13px] text-gray-400 pt-0.5">
                Manage your account, security, and preferences.
              </p>
            </header>

            {/* ───── Account card: username + password ───── */}
            <div className="bg-[#101217] border border-[#1d202b] rounded-xl p-6 sm:p-7 space-y-8 shadow-xl">

              {/* Avatar row */}
              <div className="flex items-center gap-4 pb-2 border-b border-[#1c1f2a]">
                <div className="w-16 h-16 rounded-full bg-[#1b1e28] border border-[#272b38] flex items-center justify-center text-lg font-normal text-gray-200">
                  {initials}
                </div>
                <div className="space-y-1">
                  <h2 className="text-xs font-medium text-gray-200">Your account</h2>
                  <p className="text-[11px] text-gray-500">{user.email}</p>
                </div>
              </div>

              {/* Username section */}
              <form onSubmit={changeUsername} className="space-y-3">
                <div>
                  <h3 className="text-sm font-medium text-white mb-1">Username</h3>
                  <p className="text-[11px] text-gray-500 mb-3">3–20 characters. This is your public handle.</p>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    required minLength={3} maxLength={20}
                    className="flex-1 bg-[#12141a] text-xs text-gray-200 border border-[#232733] rounded-md px-3.5 py-2.5 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
                  />
                  <button type="submit" disabled={busy !== null || newUsername === user.username}
                    className="px-4 py-2 rounded-md bg-[#5552f6] hover:bg-[#4743eb] text-white text-xs font-medium disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
                    {busy === 'username' ? 'Saving...' : 'Save'}
                  </button>
                </div>
                {usernameMsg && (
                  <p className={`text-[11px] ${usernameMsg.type === 'ok' ? 'text-green-400' : 'text-[#ea5a65]'}`}>
                    {usernameMsg.text}
                  </p>
                )}
              </form>

              {/* Divider */}
              <div className="border-t border-[#1c1f2a]"></div>

              {/* Password section */}
              <form onSubmit={changePassword} className="space-y-3">
                <div>
                  <h3 className="text-sm font-medium text-white mb-1">Password</h3>
                  <p className="text-[11px] text-gray-500 mb-3">Changing your password logs out all other devices.</p>
                </div>
                <input
                  type="password"
                  placeholder="Current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required minLength={8} autoComplete="current-password"
                  className="w-full bg-[#12141a] text-xs text-gray-200 placeholder-gray-500 border border-[#232733] rounded-md px-3.5 py-2.5 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
                />
                <input
                  type="password"
                  placeholder="New password (min 8 characters)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required minLength={8} autoComplete="new-password"
                  className="w-full bg-[#12141a] text-xs text-gray-200 placeholder-gray-500 border border-[#232733] rounded-md px-3.5 py-2.5 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
                />
                <input
                  type="password"
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required minLength={8} autoComplete="new-password"
                  className="w-full bg-[#12141a] text-xs text-gray-200 placeholder-gray-500 border border-[#232733] rounded-md px-3.5 py-2.5 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
                />
                <div className="flex items-center justify-between pt-1">
                  <div className="text-[11px]">
                    {passwordMsg && (
                      <span className={passwordMsg.type === 'ok' ? 'text-green-400' : 'text-[#ea5a65]'}>{passwordMsg.text}</span>
                    )}
                  </div>
                  <button type="submit" disabled={busy !== null}
                    className="px-4 py-2 rounded-md bg-[#5552f6] hover:bg-[#4743eb] text-white text-xs font-medium disabled:opacity-40 transition-colors">
                    {busy === 'password' ? 'Updating...' : 'Change password'}
                  </button>
                </div>
              </form>
            </div>

            {/* ───── Danger zone ───── */}
            <div className="bg-[#101217] border border-[#ea5a65]/30 rounded-xl p-6 sm:p-7 space-y-4 shadow-xl">
              <div>
                <h3 className="text-sm font-medium text-[#ea5a65] mb-1">Delete account</h3>
                <p className="text-[11px] text-gray-500">Permanently removes your account, all posts, and pending resets. This cannot be undone.</p>
              </div>
              <form onSubmit={deleteAccount} className="flex items-center gap-3">
                <input
                  type="password"
                  placeholder="Confirm with your password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  required minLength={8}
                  className="flex-1 bg-[#12141a] text-xs text-gray-200 placeholder-gray-500 border border-[#232733] rounded-md px-3.5 py-2.5 focus:outline-none focus:border-[#ea5a65] focus:ring-1 focus:ring-[#ea5a65] transition-colors"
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

          </div>
        </main>
      </div>
    </div>
    )

}
