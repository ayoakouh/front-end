import { useState, useEffect, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiError } from '../api/functions'
import { api, setAccessToken, setCurrentUser, type AuthUser } from '../api/api'
import { useI18n } from '../i18n'
import AccountSection from '../components/setting/AccountSection'
import TwoFactorSection from '../components/setting/TwoFactorSection'
import ApiKeysSection from '../components/setting/ApiKeysSection'
import DangerZone from '../components/setting/DangerZone'
import type { ChangePasswordForm, DeleteAccountForm, ProfileForm } from '../types/forms'

type User = {
  id: number
  username: string
  email: string
  avatar_url: string | null
  expertise: string | null
  bio: string | null
  interview_passed?: boolean
  totp_enabled?: boolean
  has_password?: boolean
}

export default function Setting() {
  const { t } = useI18n()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  const [profile, setProfile] = useState<ProfileForm>({ username: '', bio: '' })
  const [passwords, setPasswords] = useState<ChangePasswordForm>({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [deletion, setDeletion] = useState<DeleteAccountForm>({ confirm: '', code: '' })

  const [usernameMsg, setUsernameMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [bioMsg, setBioMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [deleteMsg, setDeleteMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [busy, setBusy] = useState<null | 'username' | 'bio' | 'password' | 'delete' | 'delete-code' | 'avatar'>(null)

  const [avatarMsg, setAvatarMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  useEffect(() => {
    api('/auth/me')
      .then((res) => {
        if (res.status === 401) {
          navigate('/login')
          return null
        }
        if (!res.ok) return null
        return res.json()
      })
      .then((data) => {
        if (data) {
          setUser(data)
          setProfile({ username: data.username, bio: data.bio ?? '' })
        }
      })
      .catch(() => { /* keep user on page if server is temporarily unreachable */ })
      .finally(() => setLoading(false))
  }, [navigate])

  const changeUsername = async (e: FormEvent) => {
    e.preventDefault()
    setUsernameMsg(null)
    setBusy('username')
    try {
      const res = await api('/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: profile.username }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) {
        setUsernameMsg({ type: 'err', text: apiError(body, t('Update failed.')) })
        return
      }
      setUser(body)
      setCurrentUser(body)
      setUsernameMsg({ type: 'ok', text: t('Username updated.') })
    } catch {
      setUsernameMsg({ type: 'err', text: t('server down try later') })
    } finally {
      setBusy(null)
    }
  }

  const changeBio = async (e: FormEvent) => {
    e.preventDefault()
    setBioMsg(null)
    setBusy('bio')
    try {
      const res = await api('/auth/me/bio', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bio: profile.bio }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) {
        setBioMsg({ type: 'err', text: apiError(body, t('Update failed.')) })
        return
      }
      setUser(body)
      setCurrentUser(body)
      setProfile((prev) => ({ ...prev, bio: body.bio ?? '' }))
      setBioMsg({ type: 'ok', text: t('Bio updated.') })
    } catch {
      setBioMsg({ type: 'err', text: t('server down try later') })
    } finally {
      setBusy(null)
    }
  }

  const changePassword = async (e: FormEvent) => {
    e.preventDefault()
    setPasswordMsg(null)
    if (passwords.newPassword !== passwords.confirmPassword) {
      setPasswordMsg({ type: 'err', text: t('Password does not match') })
      return
    }
    setBusy('password')
    try {
      const res = await api('/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ c_password: passwords.currentPassword, n_password: passwords.newPassword }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) {
        setPasswordMsg({ type: 'err', text: apiError(body, t('Password Update failed.')) })
        return
      }
      setAccessToken(body.access_token)
      setPasswordMsg({ type: 'ok', text: t('Password has beed updated') })
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' })
    } catch {
      setPasswordMsg({ type: 'err', text: t('server down try later') })
    } finally {
      setBusy(null)
    }
  }

  const sendDeleteCode = async (): Promise<boolean> => {
    setDeleteMsg(null)
    setBusy('delete-code')
    try {
      const res = await api('/auth/delete/send-code', {
        method: 'POST',
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) {
        setDeleteMsg({ type: 'err', text: apiError(body, t('Could not send verification code.')) })
        return false
      }
      setDeleteMsg({ type: 'ok', text: t('Verification code sent to your email.') })
      return true
    } catch {
      setDeleteMsg({ type: 'err', text: t('server down try later.') })
      return false
    } finally {
      setBusy(null)
    }
  }

  const deleteAccount = async (e: FormEvent) => {
    e.preventDefault()
    setDeleteMsg(null)
    setBusy('delete')
    try {
      const res = await api('/auth/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(deletion),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) {
        setDeleteMsg({ type: 'err', text: apiError(body, t('Delete failed.')) })
        return
      }
      setAccessToken(null)
      setCurrentUser(null)
      navigate('/login')
    } catch {
      setDeleteMsg({ type: 'err', text: t('server down try later.') })
    } finally {
      setBusy(null)
    }
  }

  const uploadAvatar = async (file: File) => {
    setAvatarMsg(null)
    setBusy('avatar')

    const formData = new FormData()
    formData.append('file', file)

    try {
      const res = await api('/auth/avatar', { method: 'POST', body: formData })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) {
        setAvatarMsg({ type: 'err', text: apiError(body, t('Upload Failed.')) })
        return
      }
      setUser((prev) => (prev ? { ...prev, avatar_url: body.avatar_url } : prev))
      setCurrentUser({ ...user!, avatar_url: body.avatar_url, expertise: user!.expertise } as AuthUser)
      setAvatarMsg({ type: 'ok', text: t('Avatar Updated.') })
    } catch {
      setAvatarMsg({ type: 'err', text: t('Server down.') })
    } finally {
      setBusy(null)
    }
  }

  if (loading)
    return <p className="py-8 text-sm text-text-secondary">{t('Loading...')}</p>

  if (!user) return null

  return (
    <section className="w-full max-w-2xl mx-auto py-8 space-y-6">
            <header className="space-y-1">
              <p className="text-[10px] tracking-[0.16em] uppercase font-semibold text-text-muted">
                {t('ACCOUNT /')} <Link to="/profile" className="hover:text-text-light">{t('PUBLIC PROFILE')}</Link>
              </p>
              <h1 className="text-3xl sm:text-[34px] font-normal tracking-tight text-text-primary font-serif pt-1">
                {t('Settings')}
              </h1>
              <p className="text-xs sm:text-[13px] text-text-secondary pt-0.5">
                {t('Manage your account, security, and preferences.')}
              </p>
            </header>

            <AccountSection
              user={user}
              newUsername={profile.username}
              newBio={profile.bio}
              currentPassword={passwords.currentPassword}
              newPassword={passwords.newPassword}
              confirmPassword={passwords.confirmPassword}
              usernameMsg={usernameMsg}
              bioMsg={bioMsg}
              passwordMsg={passwordMsg}
              avatarMsg={avatarMsg}
              busy={busy}
              setNewUsername={(username) => setProfile({ ...profile, username })}
              setNewBio={(bio) => setProfile({ ...profile, bio })}
              setCurrentPassword={(currentPassword) => setPasswords({ ...passwords, currentPassword })}
              setNewPassword={(newPassword) => setPasswords({ ...passwords, newPassword })}
              setConfirmPassword={(confirmPassword) => setPasswords({ ...passwords, confirmPassword })}
              changeUsername={changeUsername}
              changeBio={changeBio}
              changePassword={changePassword}
              uploadAvatar={uploadAvatar}
            />

            <TwoFactorSection
              enabled={Boolean(user.totp_enabled)}
              hasPassword={user.has_password ?? true}
              onStatusChange={(enabled) =>
                setUser((prev) => (prev ? { ...prev, totp_enabled: enabled } : prev))
              }
            />

            {user.interview_passed && <ApiKeysSection />}

            <DangerZone
              userEmail={user.email}
              totpEnabled={Boolean(user.totp_enabled)}
              deleteConf={deletion.confirm}
              deleteCode={deletion.code}
              deleteMsg={deleteMsg}
              busy={busy}
              setDeleteConf={(confirm) => setDeletion({ ...deletion, confirm })}
              setDeleteCode={(code) => setDeletion({ ...deletion, code })}
              setDeleteMsg={setDeleteMsg}
              sendDeleteCode={sendDeleteCode}
              deleteAccount={deleteAccount}
            />
    </section>
  )
}