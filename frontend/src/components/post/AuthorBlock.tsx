import { Link } from 'react-router-dom'
import Avatar from '../Avatar'
import { useInterviewCooldown } from '../../hooks/useInterviewCooldown'
import { useI18n } from '../../i18n'
import { getConnections, getIncomingrequests, getOutgoingRequests, sendFriendRequest } from '../../friends/api'
import Button from '../ui/Button'
import { useEffect, useState} from "react"
import { useAuth } from '../../api/api' 

type AuthorBlockProps = {
    authorId?: number
    avatarInitials: string
    name: string
    role: string
    verified?: boolean
}

export default function AuthorBlock({
    authorId,
    avatarInitials,
    name,
    role,
    verified = false,
}: AuthorBlockProps) {
    const { t } = useI18n()
    const { isFailed } = useInterviewCooldown()
    const userId = useAuth()?.id
    const canConnect =
    userId !== undefined && authorId !== undefined && userId !== authorId && !isFailed

    const [status, setStatus] = useState<
        "loading" | "none" | "sent" | "connected" | "incoming" | "unavailable"
    >("loading")
    const [sending, setSending] = useState(false)
    const [requestError, setRequestError] = useState("")
    useEffect(() => {
        if (!canConnect)
            return
        let cancelled = false
        setStatus("loading")

        Promise.all([getConnections(), getOutgoingRequests(), getIncomingrequests()])
        .then(([Friends, sent, incoming]) => {
            if (cancelled)
                return
            if(Friends.some((item) => item.other_user.id === authorId))
                setStatus("connected")
            else if (sent.some((item) => item.other_user.id === authorId))
                setStatus("sent")
            else if (incoming.some((item) => item.other_user.id === authorId))
                setStatus("incoming")
            else
                setStatus("none")
        }) .catch(() => {
            if(!cancelled)
                    setStatus("unavailable")
        })
        return () => { cancelled = true }
    }, [canConnect, authorId, userId])
    async function handleConnect() {
        if(!canConnect || authorId === undefined || sending)
            return
        setSending(true)
        setRequestError("")
        try {
            await sendFriendRequest(authorId)
            setStatus("sent")
        } catch(error){
            setRequestError(error instanceof Error ? error.message : t("Could not send request"))
        } finally {
            setSending(false)
        }
        

    }
    const profilePath = authorId !== undefined ? `/profile/${authorId}` : undefined
    return (
        <div className="flex items-center justify-between gap-4 border-b border-[#2A2B35] pb-6 pt-2">
            <div className="flex items-center gap-3.5">
                {profilePath ? (
                    <Link to={profilePath} className="shrink-0 hover:opacity-90 transition-opacity">
                        <Avatar name={avatarInitials} size="w-10 h-10" />
                    </Link>
                ) : (
                    <Avatar name={avatarInitials} size="w-10 h-10" />
                )}
                <div>
                    <div className="flex items-center gap-2">
                        {profilePath ? (
                            <Link
                                to={profilePath}
                                className="text-sm font-semibold text-[#F4F4F7] hover:text-[#6C63FF] transition-colors"
                            >
                                {name}
                            </Link>
                        ) : (
                            <span className="text-sm font-semibold text-[#F4F4F7]">{name}</span>
                        )}
                        <span aria-hidden="true" className="text-xs text-[#5D5E6B]">.</span>
                        <span className="text-xs text-[#9E9EA7]">{role}</span>
                    </div>
                    {verified && (
                        <p className="text-[11.5px] text-[#5D5DE6B]">{t('Verified via AI')}</p>
                    )}
                </div>
            </div>
            {canConnect && (
                <div className="text-end">
                    {status == "none" && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={handleConnect}
                            disabled={sending}
                            >
                            {sending ? t("Sending...") : t("Connect")}
                            </Button>
                    )}
                    {status === "sent" && <span role="status">{t("Request sent")}</span>}
                    {status ==="connected" && <span>{t("Connected")}</span>}
                    {status ==="incoming" && (
                        <Link to="/connections?tab=requests">{t("Review their request")}</Link>
                    )}
                    {status ==="unavailable" && (
                        <span role="status">{t("Could not load friendship status")}</span>
                    )}
                    {requestError && (
                        <p role="alert" className="mt-1 text-xs text-red-400">{requestError}</p>
                    )}
                    </div>
            )}
        </div>
    )
}