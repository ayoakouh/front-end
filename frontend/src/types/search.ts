export type SearchType = 'all' | 'posts' | 'users'
export type SearchSort = 'relevance' | 'recent' | 'popular'
export type DateRange = 'all' | '24h' | '7d' | '30d'

export interface SearchAuthorItem {
    id: number
    username: string
    avatar_url: string | null
    expertise: string | null
}

export interface SearchUserItem {
    id: number
    username: string
    avatar_url: string | null
    expertise: string | null
    bio?: string | null
    created_at: string
}

export interface SearchPostItem {
    id: number
    content: string
    snippet: string
    created_at: string
    edited_at: string | null
    author: SearchAuthorItem
    like_count: number
    comment_count: number
}

export interface SearchSuggestResponse {
    query: string
    users: SearchUserItem[]
    posts: SearchPostItem[]
}

export interface PaginatedSearchResponse {
    query: string
    type: SearchType
    posts: SearchPostItem[]
    users: SearchUserItem[]
    total_posts: number
    total_users: number
    page: number
    limit: number
    total_pages: number
}

export interface PublicUserProfile {
    id: number
    username: string
    avatar_url: string | null
    expertise: string | null
    bio?: string | null
    created_at: string
    post_count: number
    is_online?: boolean
}

export interface SearchParams {
    q: string
    type?: SearchType
    sort?: SearchSort
    date_range?: DateRange
    expertise?: string
    has_comments?: boolean
    page?: number
    limit?: number
}
