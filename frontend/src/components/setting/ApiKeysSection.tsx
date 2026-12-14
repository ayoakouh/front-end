import { useEffect, useState, type FormEvent } from 'react'
import { api } from '../../api/api'
import { apiError } from '../../api/functions'
import { useI18n } from '../../i18n'

type ApiKeyItem = {
  id: number
  name: string
  key_prefix: string
  is_active: boolean
  created_at: string
  last_used_at: string | null
  expires_at: string | null
}

type CreatedApiKey = {
  id: number
  name: string
  key_prefix: string
  api_key: string
  expires_at: string | null
  created_at: string
}

const inputBase =
  'bg-bg-surface text-xs text-text-primary placeholder-text-muted border border-border-subtle rounded-md px-3.5 py-2.5 focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand transition-colors'

const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString() : null

export default function ApiKeysSection() {
  const { t } = useI18n()
  const [keys, setKeys] = useState<ApiKeyItem[]>([])
  const [loading, setLoading] = useState(true)
  const [name, setName] = useState('')
  const [expiresInDays, setExpiresInDays] = useState('')
  const [createdKey, setCreatedKey] = useState<CreatedApiKey | null>(null)
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState<null | 'create' | number>(null)
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  useEffect(() => {
    let active = true
    const loadKeys = async () => {
      try {
        const res = await api('/api-keys')
        const body = await res.json().catch(() => [])
        if (!active) return
        if (!res.ok) {
          setMsg({ type: 'err', text: apiError(body, t('Failed to load API keys.')) })
          return
        }
        setKeys(Array.isArray(body) ? body : [])
      } catch {
        if (active) setMsg({ type: 'err', text: t('server down try later') })
      } finally {
        if (active) setLoading(false)
      }
    }
    loadKeys()
    return () => {
      active = false
      setCreatedKey(null)
    }
  }, [t])

  const createKey = async (e: FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setMsg({ type: 'err', text: t('API key name cannot be blank.') })
      return
    }
    setMsg(null)
    setCopied(false)
    setBusy('create')
    try {
      const payload: { name: string; expires_in_days?: number } = { name: trimmed }
      if (expiresInDays) payload.expires_in_days = Number(expiresInDays)

      const res = await api('/api-keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) {
        setMsg({ type: 'err', text: apiError(body, t('Could not create API key.')) })
        return
      }
      setCreatedKey(body)
      setKeys((prev) => [
        {
          id: body.id,
          name: body.name,
          key_prefix: body.key_prefix,
          is_active: true,
          created_at: body.created_at,
          last_used_at: null,
          expires_at: body.expires_at,
        },
        ...prev,
      ])
      setName('')
      setExpiresInDays('')
    } catch {
      setMsg({ type: 'err', text: t('server down try later') })
    } finally {
      setBusy(null)
    }
  }

  const revokeKey = async (keyItem: ApiKeyItem) => {
    if (!window.confirm(t('Revoke API key "{name}"?', { name: keyItem.name }))) return
    setMsg(null)
    setBusy(keyItem.id)
    try {
      const res = await api(`/api-keys/${keyItem.id}`, { method: 'DELETE' })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        setMsg({ type: 'err', text: apiError(body, t('Could not revoke API key.')) })
        return
      }
      setKeys((prev) => prev.filter((k) => k.id !== keyItem.id))
      if (createdKey?.id === keyItem.id) setCreatedKey(null)
      setMsg({ type: 'ok', text: t('API key revoked.') })
    } catch {
      setMsg({ type: 'err', text: t('server down try later') })
    } finally {
      setBusy(null)
    }
  }

  const copySecret = async () => {
    if (!createdKey) return
    try {
      await navigator.clipboard.writeText(createdKey.api_key)
      setCopied(true)
    } catch {
      setMsg({ type: 'err', text: t('Copy failed. Please copy the key manually.') })
    }
  }

  return (
    <div className="bg-bg-surface border border-border-subtle rounded-xl p-6 sm:p-7 space-y-6 shadow-xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium text-text-primary">{t('Public API Keys')}</h2>
        </div>
        <a
          href="/docs"
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-brand hover:text-brand-light underline underline-offset-2"
        >
          {t('API Docs')}
        </a>
      </div>

      <form onSubmit={createKey} className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('Key name (e.g. CLI script)')}
          maxLength={100}
          disabled={busy !== null}
          className={`${inputBase} flex-1`}
        />
        <select
          value={expiresInDays}
          onChange={(e) => setExpiresInDays(e.target.value)}
          disabled={busy !== null}
          className={`${inputBase} sm:w-40`}
        >
          <option value="">{t('No expiration')}</option>
          <option value="7">{t('7 days')}</option>
          <option value="30">{t('30 days')}</option>
          <option value="90">{t('90 days')}</option>
          <option value="365">{t('365 days')}</option>
        </select>
        <button
          type="submit"
          disabled={busy !== null}
          className="px-4 py-2.5 text-xs font-medium rounded-md bg-brand hover:bg-brand-hover disabled:opacity-50 text-white transition-colors shrink-0"
        >
          {busy === 'create' ? t('Creating...') : t('Create key')}
        </button>
      </form>

      {createdKey && (
        <div className="p-4 rounded-lg bg-emerald-950/30 border border-emerald-700/40 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-emerald-800 dark:text-emerald-300">
              {t('Key created — copy it now, it will not be shown again.')}
            </span>
            <button
              type="button"
              onClick={() => setCreatedKey(null)}
              className="text-[11px] text-text-secondary hover:text-text-primary"
            >
              {t('Dismiss')}
            </button>
          </div>
          <div className="flex items-center gap-2">
            <code className="flex-1 text-xs bg-bg-elevated border border-border-subtle rounded px-3 py-2 text-emerald-700 break-all select-all">
              {createdKey.api_key}
            </code>
            <button
              type="button"
              onClick={copySecret}
              className="px-3 py-2 text-xs rounded-md bg-bg-elevated hover:bg-bg-elevated text-text-primary border border-border-subtle shrink-0"
            >
              {copied ? t('Copied') : t('Copy')}
            </button>
          </div>
        </div>
      )}

      {msg && (
        <p className={`text-xs ${msg.type === 'ok' ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
          {msg.text}
        </p>
      )}

      <div className="space-y-2">
        {loading ? (
          <p className="text-xs text-text-muted">{t('Loading API keys...')}</p>
        ) : keys.length === 0 ? (
          <p className="text-xs text-text-muted">{t('No API keys yet.')}</p>
        ) : (
          keys.map((k) => (
            <div
              key={k.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-lg bg-bg-surface border border-border-subtle"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-text-primary truncate">{k.name}</span>
                  <code className="text-[11px] text-text-secondary bg-bg-elevated px-1.5 py-0.5 rounded">
                    {k.key_prefix}…
                  </code>
                </div>
                <p className="text-[11px] text-text-muted">
                  {t('Created')} {formatDate(k.created_at)}
                  {k.last_used_at ? ` · ${t('Last used')} ${formatDate(k.last_used_at)}` : ''}
                  {k.expires_at ? ` · ${t('Expires')} ${formatDate(k.expires_at)}` : ''}
                </p>
              </div>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => revokeKey(k)}
                className="px-3 py-1.5 text-xs rounded-md border border-rose-500/40 text-rose-300 hover:bg-rose-500/10 disabled:opacity-50 transition-colors"
              >
                {busy === k.id ? t('Revoking...') : t('Revoke')}
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
