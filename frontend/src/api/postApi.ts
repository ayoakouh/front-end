import { client } from "./client";
import type { Post } from "../types/posts";
import type { Author, FlatComment } from "../components/discussion/discussionUtils";
import { timeAgo } from "../api/datetime";
import { expertiseLabel } from "./functions";
import { getInitials } from "../components/ui/Avatar";
import { parseBlocksFromBody } from "../utils/postContent";
import { translate } from "../i18n";

export interface ApiPost {
    id: number;
    content: string;
    created_at: string;
    edited_at: string | null;
    author: { id: number; username: string; expertise?: string | null; verified?: boolean };
    like_count: number;
    comment_count: number;
    liked_by_me?: boolean;
}


export interface ApiCommentAuthor {
    id: number
    username: string
    avatar_url?: string | null
    expertise?: string | null
    interview_status?: string | null
    verified?: boolean
}

export interface ApiComment {
    id: number
    content: string
    created_at: string
    edited_at?: string | null
    parent_id?: number | null
    author: ApiCommentAuthor
    like_count?: number
    liked_by_me?: boolean
}

const TOPIC_LABELS: Record<string, string> = {
    engineering: "Software Engineering",
    product: "Product & Design",
    datascience: "Data Science & AI",
    business: "Business & Strategy",
};

export function expertiseToTopic(expertise?: string | null): string {
    const key = expertise?.trim().toLowerCase();
    if (!key) return "General";
    return TOPIC_LABELS[key] ?? expertise!.trim();
}

export function apiPostToPost(api: ApiPost): Post {
    const content = api.content.trim();
    const [firstLine, ...restLines] = content.split("\n");
    const bodyText = restLines.join("\n").trim();
    const excerptSource = bodyText || content;
    const titleSource = firstLine.trim() || translate("Untitled post");
    const title =  titleSource.length > 90 ? `${titleSource.slice(0, 90)}...` : titleSource;

    const excerpt = excerptSource.length > 180 ? `${excerptSource.slice(0, 180)}...` :  excerptSource;

    const words = excerptSource.split(/\s+/).filter(Boolean).length;


    const parsedBody = parseBlocksFromBody(excerptSource);

    return {
        id: api.id,
        title,
        excerpt,
        topic: expertiseToTopic(api.author.expertise),
        readMinutes: Math.max(1, Math.round(words / 200)),
        createdAtLabel: timeAgo(api.created_at),
        author: {
            id: api.author.id,
            name: api.author.username,
            initials: getInitials(api.author.username),
            role: expertiseLabel(api.author.expertise),
            verified: Boolean(api.author.verified),
        },
        body: parsedBody.length > 0 ? parsedBody : [{ type: "paragraph", text: excerptSource }],
        likes: api.like_count,
        likedByMe: Boolean(api.liked_by_me),
        comments: api.comment_count,
        edited: Boolean(api.edited_at),
    };
}


export function apiAuthorToAuthor(api: ApiCommentAuthor): Author {
    return {
        id: api.id,
        username: api.username,
        initials: getInitials(api.username),
        title: api.expertise ? expertiseLabel(api.expertise) : undefined,
        verified: Boolean(api.verified),
        avatarUrl: api.avatar_url ?? null,
    }
}


export function apiCommentToFlat(api: ApiComment): FlatComment {
    return {
        id: api.id,
        parent_id: api.parent_id ?? null,
        content: api.content,
        created_at: api.created_at,
        edited_at: api.edited_at ?? null,
        author: apiAuthorToAuthor(api.author),
        like_count: api.like_count ?? 0,
        liked_by_me: api.liked_by_me ?? false,
    }
}


export const postApi = {
    feed: (limit = 20, offset = 0) => client.get<ApiPost[]>(`/posts?limit=${limit}&offset=${offset}`),

    get: (id: number) => client.get<ApiPost>(`/posts/${id}`),

    create: (content: string) => client.post<ApiPost>("/posts", { content }),

    update: (id: number, content: string) => client.patch<ApiPost>(`/posts/${id}`, { content }),

    userPosts: (username: string, limit = 50, offset = 0) =>
        client.get<ApiPost[]>(`/posts/user/${encodeURIComponent(username)}?limit=${limit}&offset=${offset}`),

    remove: (id: number) => client.delete<null>(`/posts/${id}`),

    comments: (postId: number) => client.get<ApiComment[]>(`/posts/${postId}/comments?limit=200`),
    
    addComment: (postId: number, content: string, parentId?: number) =>
        client.post<ApiComment>(`/posts/${postId}/comments`, { content, parent_id: parentId ?? null }),
    
    editComment: (postId: number, commentId: number, content: string) =>
        client.patch<ApiComment>(`/posts/${postId}/comments/${commentId}`, { content }),
    
    deleteComment: (postId: number, commentId: number) =>
        client.delete(`/posts/${postId}/comments/${commentId}`),

    toggleCommentLike: (postId: number, commentId: number) =>
        client.post<{ liked: boolean; like_count: number }>(`/posts/${postId}/comments/${commentId}/like`),

    likeStatus: (postId: number) => client.get<{ liked: boolean; like_count: number }>(`/posts/${postId}/like`),

    toggleLike: (postId: number) => client.post<{ liked: boolean; like_count: number }>(`/posts/${postId}/like`),
};