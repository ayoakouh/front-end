import type {Person} from "../types/friends";
import { PersonInfo } from "./PersonInfo";
import { timeAgo } from "../../api/datetime";
import { useI18n } from "../../i18n";

type RequestCardProps = {
    person: Person;
    receivedDate: string;
    mutualConnections?: number;
    onAccept: () => void;
    onDecline: () => void;
};

export function RequestCard({ person, receivedDate, mutualConnections = 0, onAccept, onDecline}: RequestCardProps) {
    const { t } = useI18n();
    const mutualLabel = mutualConnections === 1
        ? t("{count} mutual connection", { count: mutualConnections })
        : t("{count} mutual connections", { count: mutualConnections });

    return (
        <article className="bg-bg-surface border border-border-subtle rounded-xl p-5 flex flex-col justify-between hover:border-zinc-700 transition-colors shadow-sm text-left">
            <div>
                <div className="text-[11px] text-zinc-500 mb-3.5">
                    {t("Received {time}", { time: timeAgo(receivedDate) })}
                </div>
                    <PersonInfo person={person} />
                    {person.bio?.trim() && (
                        <p className="mt-3.5 text-xs leading-relaxed text-zinc-400 line-clamp-2">
                            {person.bio}
                        </p>
                    )}
            </div>
            <div className="mt-5 pt-3 border-t border-border-subtle flex items-center justify-between gap-2">
                <span className="text-[11px] text-zinc-400">
                    {mutualLabel}
                </span>
                <div className="flex items-center space-x-2">
                    <button
                        type="button"
                        className="text-xs font-medium text-text-light hover:text-text-primary px-3 py-1.5 rounded-md hover:bg-bg-elevated transition-colors"
                        onClick={onDecline}
                    >
                        {t("Decline")}
                    </button>
                    <button
                        type="button"
                        onClick={onAccept}
                        className="text-xs font-medium bg-brand hover:bg-brand-hover text-white px-4 py-1.5 rounded-md transition-colors shadow-sm"
                    >
                        {t("Accept")}
                    </button>
                </div>
            </div>
        </article>
    );
}




{/* <p className="mb-3 text-xs text-text-secondary"> */}
  {/* Received {new Date(receivedDate).toLocaleDateString("en-GB")} */}
{/* </p> */}
// 
// What this does:
// 
// - new Date(receivedDate) converts the date string into a JavaScript date object.
// - .toLocaleDateString("en-GB") displays it in day/month/year order.
// - mb-3 adds space below the paragraph.
// 

// | Class | What it does |
// |---|---|
// | rounded-xl | Rounds the corners |
// | border | Adds a thin border |
// | border-slate-700 | Sets the border color |
// | bg-slate-900 | Adds a dark background |
// | p-5 | Adds space inside the card |
// | text-left | Aligns text to the left |
// | text-text-primary | Gives ordinary text a light color |



//Bottunes ::

// Understand the new classes:
// 
// | Class | Meaning |
// |---|---|
// | mt-4 | Space above the action row |
// | border-t | Border only along the top |
// | pt-4 | Space between that border and the buttons |
// | justify-end | Moves the buttons to the right |
// | gap-2 | Space between buttons |
// | px-4 | Padding on the left and right |
// | py-2 | Padding on the top and bottom |
// | hover:bg-indigo-600 | Changes the background when the pointer is over Accept |
// 