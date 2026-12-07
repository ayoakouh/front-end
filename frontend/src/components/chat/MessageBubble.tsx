import type { MessageResponse } from "../../types/api"
import { formatTime } from "../../api/datetime"


type MessageBubbleProps = {
    message: MessageResponse
    isCurrentUser: boolean
}




export default function MessageBubble({ message, isCurrentUser } : MessageBubbleProps) 
{
    return (
        <div className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[70%] px-4 py-2 rounded-2xl text-sm leading-relaxed ${isCurrentUser ? 'bg-[#6c63FF] text-white rounded-ee-none' : 'bg-[#2A2B35] text-[#F4F4F7] rounded-es-none'}`}>
                <p dir="auto" className="whitespace-pre-wrap wrap-break-word">{message.content}</p>
                <div className={`flex justify-end items-center gap-1 mt-1 text-[10px] ${isCurrentUser ? 'text-white/70' : 'text-[#5D5E6B]'}`}>
                    <span>{formatTime(message.created_at)}</span>
                </div>

            </div>
        </div>
    )
}