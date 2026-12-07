// ── NEW FILE: frontend/src/components/posts/ProfilePosts.tsx
// ── CHANGED: copied verbatim from abrami's src/components/posts/ProfilePosts.tsx.
import { useState } from "react";
import { Link } from "react-router-dom";
import { useInterviewCooldown } from "../../hooks/useInterviewCooldown";
import { useI18n } from "../../i18n";
import PostComp from './PostComp';
import PostsFeed from "./PostsFeed";

type Props = {username: string; currentUserId: number; onCountChange?: (count: number) => void}

export default function ProfilePosts({username, currentUserId, onCountChange}: Props)
{
    const { t } = useI18n()
    const { isFailed, isLocked } = useInterviewCooldown()
    const [refreshKey, setRefreshKey] = useState(0)
    return (
        <div className="space-y-5">
            {isFailed ? (
                <div className="bg-[#13141B] border border-amber-500/25 rounded-xl p-5 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-200">
                    <span>{t('Publishing is disabled while your account is in read-only mode.')}</span>
                    <Link
                        to={isLocked ? '/interview/failed' : '/interview'}
                        className="px-3 py-1.5 rounded-md bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 font-medium transition-colors"
                    >
                        {isLocked ? t('View Status') : t('Retake Interview')}
                    </Link>
                </div>
            ) : (
                <PostComp onCreated={() => setRefreshKey((k) => k + 1)} />
            )}
            <PostsFeed username={username} currentUserId={currentUserId} refreshKey={refreshKey} onCountChange={onCountChange} />
        </div>
    )
}
