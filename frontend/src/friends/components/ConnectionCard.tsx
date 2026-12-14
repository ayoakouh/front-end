import { useState } from "react";
import type {Person} from "../types/friends";
import { PersonInfo } from "./PersonInfo";
import { Link, useNavigate } from "react-router-dom";
import { formatDate } from "../../api/datetime";
import { chatApi } from "../../api/chatApi";
import { useI18n } from "../../i18n";
import { devError } from "../../utils/devLog";

type ConnectionCardProps = {
    person: Person;
    connectedDate: string;
    mutualConnections?: number;
    onRemove: () => void;
};

export function ConnectionCard({
    person, connectedDate, mutualConnections = 0, onRemove }: ConnectionCardProps ){
        const { t } = useI18n();
        const navigate = useNavigate();
        const [openingChat, setOpeningChat] = useState(false);

        const mutualLabel = mutualConnections === 1
            ? t("{count} mutual connection", { count: mutualConnections })
            : t("{count} mutual connections", { count: mutualConnections });

        async function handleMessage() {
            setOpeningChat(true);
            try {
                const conv = await chatApi.createConversation({ recipient_id: person.id });
                navigate(`/messages?conversation=${conv.id}`);
            } catch (err) {
                devError("Could not start conversation:", err);
            } finally {
                setOpeningChat(false);
            }
        }

        return (
            <article className="bg-bg-surface border border-border-subtle rounded-xl p-5 flex flex-col justify-between hover:border-zinc-700 transition-colors shadow-sm text-left">
                <div>
                    <div className="text-[11px] text-zinc-500 mb-3.5">
                        {t("Connected {date}", { date: formatDate(connectedDate) })}
                    </div>
                    <PersonInfo person={person} />
                    {person.bio?.trim() && (
                        <p className="mt-3.5 text-xs leading-relaxed text-zinc-400 line-clamp-2">
                            {person.bio}
                        </p>
                    )}
                </div>
                <div className="mt-5 pt-3 border-t border-[#1e2027] flex items-center justify-between gap-2">
                    <span className="text-[11px] text-zinc-400">
                        {mutualLabel}
                    </span>
                    <div className="flex items-center space-x-2">
                        <button
                            type="button"
                            onClick={onRemove}
                            className="text-xs font-medium text-zinc-400 hover:text-red-400 px-2.5 py-1.5 rounded-md hover:bg-bg-elevated transition-colors"
                        >
                            {t("Remove")}
                        </button>
                        <Link
                            to={`/profile/${encodeURIComponent(person.username)}`}
                            className="text-xs font-medium text-text-light hover:text-text-primary px-3 py-1.5 rounded-md hover:bg-bg-elevated transition-colors"
                        >
                            {t("Profile")}
                        </Link>
                        <button
                            type="button"
                            disabled={openingChat}
                            onClick={handleMessage}
                            className="text-xs font-medium bg-brand hover:bg-brand-hover text-white px-4 py-1.5 rounded-md transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
                        >
                            {openingChat ? t("Opening...") : t("Message")}
                        </button>
                    </div>
                </div>
            </article>
        );
}