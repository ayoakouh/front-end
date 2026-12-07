import Avatar from "../Avatar"
import { useI18n } from "../../i18n"


type ConversationItemProps = {
    name: string
    lastMessage: string | null
    unreadCount: number
    updatedAt: string
    isSelected: boolean
    online?: boolean
    onSelect: () => void
}

export default function ConversationItem({ name, lastMessage, unreadCount, updatedAt, isSelected, online, onSelect} : ConversationItemProps) 
{
    const { t } = useI18n()

    return (
        <div
         onClick={onSelect}
         className={`
            flex items-center gap-3 p-3 rounded-lg cursor-pointer
            ${isSelected ? "bg-[#1e2029] border border-[#3F404E]" : "hover:bg-[#1a1b23]"}
            transition-colors`} 
        >
        <Avatar name={name} size="w-10 h-10" online={online} />
        <div className="flex-1 min-w-0">
            <div className="flex justify-between items-center gap-2 mb-0.5">
            <span className="text-sm font-medium text-[#F4F4F7] truncate min-w-0">
            {name}
            </span>
            <span className={`text-xs shrink-0 ${isSelected ? "text-[#9E9EA7]" : "text-[#5D5E6B]"}`}>
            <bdi>{updatedAt}</bdi>
            </span>
            </div>
            <p dir="auto" className={`text-xs truncate ${isSelected ? "text-[#9E9EA7]" : "text-[#5D5E6B]"}`}>
                {lastMessage ?? t("No messages yet")}
            </p> 
        </div>

        {unreadCount > 0 && (
            <div className="w-5 h-5 shrink-0 rounded-full bg-[#6C63FF] text-white text-[10px] font-semibold flex items-center justify-center">
                {unreadCount}
            </div>
        )}
        </div>
    )

}
