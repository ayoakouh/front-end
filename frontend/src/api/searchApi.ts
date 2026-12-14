import { client } from './client'
import type {
    PaginatedSearchResponse,
    PublicUserProfile,
    SearchParams,
    SearchSuggestResponse,
} from '../types/search'

export const MAX_SEARCH_QUERY_LENGTH = 100

export function sanitizeSearchQuery(raw: string): string {
    return raw.replace(/[\x00-\x1f\x7f]/g, ' ').replace(/\s+/g, ' ').trim()
}

export const searchApi = {
    suggest: (q: string, signal?: AbortSignal) => {
        const params = new URLSearchParams({ q })
        return client.get<SearchSuggestResponse>(`/search/suggest?${params.toString()}`, { signal })
    },

    search: (queryParams: SearchParams, signal?: AbortSignal) => {
        const params = new URLSearchParams()
        params.set('q', queryParams.q)
        if (queryParams.type) params.set('type', queryParams.type)
        if (queryParams.sort) params.set('sort', queryParams.sort)
        if (queryParams.date_range) params.set('date_range', queryParams.date_range)
        if (queryParams.expertise) params.set('expertise', queryParams.expertise)
        if (queryParams.has_comments) params.set('has_comments', 'true')
        if (queryParams.page) params.set('page', String(queryParams.page))
        if (queryParams.limit) params.set('limit', String(queryParams.limit))
        return client.get<PaginatedSearchResponse>(`/search?${params.toString()}`, { signal })
    },

    getPublicProfile: (username: string, signal?: AbortSignal) =>
        client.get<PublicUserProfile>(`/auth/users/${encodeURIComponent(username)}`, { signal },
    ),
}
