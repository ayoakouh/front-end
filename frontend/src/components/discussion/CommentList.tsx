// import CommentItem from './CommentItem'
// import type { Comment } from '../../types/posts'

// type CommentListProps = {
//     comments: Comment[]
//     postAuthorId?: number
//     onReply: (parentId: number, content: string) => Promise<void>
//     onEdit: (commentId: number, content: string) => Promise<void>
//     onDelete: (commentId: number) => Promise<void>
// }

// export default function CommentList({
//     comments,
//     postAuthorId,
//     onReply,
//     onEdit,
//     onDelete,
// }: CommentListProps) {
//     if (comments.length === 0) {
//         return (
//             <div className="rounded-lg border border-dashed border-[#2A2B35] p-6 text-center text-sm text-[#9E9EA7]">
//                 No comments yet. Be the first to share your thoughts!
//             </div>
//         )
//     }

//     return (
//         <div className="space-y-4">
//             {comments.map((comment) => (
//                 <CommentItem
//                     key={comment.id}
//                     comment={comment}
//                     postAuthorId={postAuthorId}
//                     onReply={onReply}
//                     onEdit={onEdit}
//                     onDelete={onDelete}
//                 />
//             ))}
//         </div>
//     )
// }