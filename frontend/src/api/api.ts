import { useSyncExternalStore } from 'react'
import { translate } from '../i18n'

let accessToken: string | null = null
let refreshPromise: Promise<boolean> | null = null
let sessionDead = false
let authReady = false
let bootstrapping = false

export type AuthUser = {
	id: number
	username: string
	email: string
	avatar_url: string | null
	expertise: string | null
	bio?: string | null
	interview_passed: boolean
	totp_enabled?: boolean
	has_password?: boolean
	interview_status?: 'passed' | 'failed' | 'pending' | 'unverified'
	interview_fail_count?: number
	interview_retry_after?: string | null
	interview_current_cooldown_hours?: number
	interview_next_cooldown_hours?: number
	interview_last_score?: number | null
	interview_last_feedback?: string[]
	interview_last_reason?: string | null
}
const skipRefPaths = new Set<string>(['/auth/login', '/auth/2fa/login', '/auth/register', '/auth/refresh'])

// The session lives in a module variable, so React needs a store to re-render
// when it appears/disappears (otherwise pages never learn a user is logged in).
let currentUser: AuthUser | null = null
const authListeners = new Set<() => void>()

function subscribeAuth(listener: () => void)
{
	authListeners.add(listener)
	return () => { authListeners.delete(listener) }
}

export function setCurrentUser(u: AuthUser | null)
{
	currentUser = u
	authListeners.forEach((l) => l())
}

export function getAuthReady(): boolean
{
	return authReady
}
export function useAuthReady(): boolean
{
	return useSyncExternalStore(subscribeAuth, getAuthReady)
}

export function getCurrentUser()
{
	return currentUser
}

export function useAuth(): AuthUser | null
{
	return useSyncExternalStore(subscribeAuth, getCurrentUser)
}

export function setAccessToken(t: string | null)
{
	accessToken = t
	if (t)
		sessionDead = false
}

export function getAccessToken()
{
	return accessToken
}

export async function tryRefresh(): Promise<boolean>
{
	if (refreshPromise)
		return refreshPromise
	refreshPromise = (async () => {
		try
		{
			const res = await fetch('/auth/refresh', {method: 'POST', credentials: 'include'})
			if (!res.ok || res.status === 204)
				return false
			const data = await res.json()
			if (typeof data?.access_token !== 'string')
				return false
			accessToken = data.access_token
			return true
		}
		catch
		{
			return false
		}
		finally
		{
			refreshPromise = null
		}
	})()
	return refreshPromise
}

export async function api(path: string, opts: RequestInit = {}): Promise<Response>
{
	if (sessionDead && !skipRefPaths.has(path))
	{
		return new Response(JSON.stringify({detail: translate('Session Expired')}), {status: 401, headers: {'Content-Type': 'application/json'}})

		// return new Response(null, {status: 401})

	}

	const headers = new Headers(opts.headers)
	if (accessToken)
		headers.set('Authorization', `Bearer ${accessToken}`)
	let res = await fetch(path, { ...opts, headers, credentials: 'include'})

	if (res.status === 401 && !(skipRefPaths.has(path)))
	{
		const ok = await tryRefresh()
		if (ok)
		{
			headers.set('Authorization', `Bearer ${accessToken}`)
			res = await fetch(path, { ...opts, headers, credentials: 'include'})
		}
		else if (res.status === 401)
		{
			if (!sessionDead)
			{
				sessionDead = true
				accessToken = null
				setCurrentUser(null)
				// authReady = false
				if (window.location.pathname.toLowerCase() !== '/login'
					&& window.location.pathname.toLowerCase() !== '/register')
				{
					window.location.href = '/login'
				}
			}
		}
	}
	return res
}

export async function logout(): Promise<void>
{
	try{
		await api('/auth/logout', {method: 'POST'})
	}	
	catch {
		// ignore logout network errors
	}
	accessToken = null
	setCurrentUser(null)
	window.location.replace('/login')
}

export async function bootstrapAuth(): Promise<AuthUser | null>
{
	if (bootstrapping)
		return null
	bootstrapping = true
	try
	{
		const ok = await tryRefresh()
		if (!ok)
		{
			setCurrentUser(null)
			return null
		}
		try
		{
			const res = await api('/auth/me')
			if (!res.ok)
			{
				accessToken = null
				setCurrentUser(null)
				return null
			}
			const user: AuthUser = await res.json()
			setCurrentUser(user)
			return user
		}
		catch
		{
			accessToken = null
			setCurrentUser(null)
			return null
		}
	}
	finally
	{
		bootstrapping = false
		authReady = true
		authListeners.forEach((l) => l())
	}
}




export async function loadCurrentUser(): Promise<AuthUser | null> {
	try {
		const res = await api('/auth/me')
		if (!res.ok)
			return null
		const user: AuthUser = await res.json()
		setCurrentUser(user)
		return user
	}
	catch {
		return null
	}
}
