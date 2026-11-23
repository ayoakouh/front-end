let accessToken: string | null = null
let refershPromise: Promise<boolean> | null = null

export function setAccessToken(t: string | null)
{
	accessToken = t
}

export function getAccessToken()
{
	return accessToken
}

async function tryRefresh(): Promise<boolean>
{
	if (refershPromise)
		return refershPromise
	refershPromise = (async () => {
		try
		{
			const res = await fetch('/auth/refresh', {method: 'POST', credentials: 'include'})
			if (!res.ok)
				return false
			const data = await res.json()
			accessToken = data.access_token
			return true
		}
		catch
		{
			return false
		}
		finally
		{
			refershPromise = null
		}
	})()
	return refershPromise
}

export async function api(path: string, opts: RequestInit = {}): Promise<Response>
{
	const headers = new Headers(opts.headers)
	if (accessToken)
		headers.set('Authorization', `Bearer ${accessToken}`)
	let res = await fetch(path, { ...opts, headers, credentials: 'include'})

	if (res.status === 401 && accessToken)
	{
		const ok = await tryRefresh()
		if (ok)
		{
			headers.set('Authorization', `Bearer ${accessToken}`)
			res = await fetch(path, { ...opts, headers, credentials: 'include'})
		}
		else
		{
			accessToken = null
			if (window.location.pathname !== '/login' && window.location.pathname !== '/Register')
			{
				window.location.href = '/login'
			}
		}
	}
	return res
}

export async function bootsrapAuth()
{
	await tryRefresh()
}

