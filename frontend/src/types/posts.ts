export type PostBlock = 
    | { type: 'paragraph'; text: string}
    | { type: 'heading'  ; text: string}
    | { type: 'quote'    ; text: string}


export interface PostAuthor {
    id: number
    name: string
    initials: string
    role: string
    verified: boolean
}


export interface Post {
    id: number
    title: string
    excerpt: string
    topic: string
    readMinutes: number
    createdAtLabel: string
    author: PostAuthor
    body: PostBlock[]
    likes: number
    likedByMe?: boolean
    comments: number
    /** true when the author edited the post after publishing */
    edited?: boolean
}



export interface Comment {
    id: number
    author: PostAuthor
    createdAtLabel: string
    body: string
    likes: number
    isPostAuthor?: boolean
    replies: Comment[]
}

export interface Topic {
    id: string
    label: string
    count: number
}

export interface InterviewStep {
    current: number
    total:   number
    label:   string
}


export interface InterviewQuestion {
    id: number
    question: string
    hint: string
}