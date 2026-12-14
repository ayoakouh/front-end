import { RequestCard } from "./components/RequestCard";
import { ConnectionCard } from "./components/ConnectionCard";
import { PageHeading } from "./components/PageHeading";
import { ConnectionsTabs } from "./components/ConnectionsTabs";
import { ListToolbar } from "./components/ListToolbar";
import { useState, useEffect, useMemo } from "react";
import { getCurrentUser, getConnections, getIncomingrequests,
removeFriend,  respondToFriendrequests,
getOutgoingRequests, cancelFriendRequest} from "./api";
import type { Person } from "./types/friends";
import type { FriendshipListItem } from "./types/friends";
import { useSearchParams } from "react-router-dom";
import { useI18n } from "../i18n";
import { devError } from "../utils/devLog";

export function FriendsPage()
{
    const { t } = useI18n();
    const [connections, setConnections] = useState<FriendshipListItem[]>([]);
    const [friendships, setFriendships] = useState<FriendshipListItem[]>([]);
    const [sentRequests, setSentRequests] = useState<FriendshipListItem[]>([]);
    const [searchParams, setSearchParams] = useSearchParams();
    const activeView = searchParams.get("tab") === "requests" ? "requests" : "connections";
    const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
    const [, setCurrentUser] = useState<Person | null>(null);
    const [userError, setUserError] = useState("");
    
    async function loadSentRequests() {
        try {
            setSentRequests(await getOutgoingRequests());
        } catch {
            setUserError(t("Could not load sent requests, Refresh to try again."));
        }
    }
    useEffect(() => {
        getCurrentUser().then(setCurrentUser).catch(() =>
            setUserError(t("Could not load your account")));
        getConnections().then(setConnections)
        .catch((error) => devError("Could not load connections: ", error));
        getIncomingrequests().then(setFriendships)
        .catch((error) => devError("Could not load incoming requests:", error));
        void loadSentRequests();
    }, []);
    const receivedRequests = useMemo(() => {
        const pending = friendships.filter(
            (friendship) => friendship.status === "pending"
        );
        return [...pending].sort((a, b) => {
            const diff = new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
            return sortOrder === "newest" ? diff : -diff;
        });
    }, [friendships, sortOrder]);

    const sortedConnections = useMemo(() => {
        return [...connections].sort((a, b) => {
            const diff = new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
            return sortOrder === "newest" ? diff : -diff;
        });
    }, [connections, sortOrder]);
    async function updateRequestStatus(requestId: number, action: "accept" | "decline") {
        try{
            await respondToFriendrequests(requestId, action);
        }
        catch {
            setUserError(
                action === "accept"
                    ? t("Could not accept the request. Please try again.")
                    : t("Could not decline the request. Please try again.")
            );
            return;
        }
        setUserError("");
        setFriendships((current) => current.filter((request) => request.id !== requestId));
        if (action === "accept") {
            try {
                setConnections(await getConnections());
            } catch {
                setUserError(t("Request accepted, Refresh to see your updated connections."));
            }
        }
    }
    async function handleRemoveFriend(otherUserId: number) {
        try {
            await removeFriend(otherUserId);
            setConnections((current) =>
                current.filter((connection) => connection.other_user.id !== otherUserId)
            );
            setUserError("");
        } catch {
            setUserError(t("Could not remove friend. Please try again."));
        }
    }
    async function handleCancelRequest(requestId: number) {
        try {
            await cancelFriendRequest(requestId);
            setSentRequests((current) =>
                current.filter((request) => request.id !== requestId)
            );
            setUserError("");
        } catch {
            setUserError(t("Could not cancel the request. Please try again."));
        }
    }
    const connectionsLabel = sortedConnections.length === 1
        ? t("{count} connection", { count: sortedConnections.length })
        : t("{count} connections", { count: sortedConnections.length });
    const pendingRequestsLabel = receivedRequests.length === 1
        ? t("{count} pending request", { count: receivedRequests.length })
        : t("{count} pending requests", { count: receivedRequests.length });
    const footerSummary = receivedRequests.length === 1
        ? t("Showing {count} request · People aren't notified when you decline their request.", { count: receivedRequests.length })
        : t("Showing {count} requests · People aren't notified when you decline their request.", { count: receivedRequests.length });

    return (
        <div className="w-full max-w-6xl py-8 px-2 sm:px-4 text-text-primary">
            {userError && (
                <div className="mb-6 rounded-xl border border-red-500/35 dark:border-red-500/25 bg-red-500/10 px-4 py-2.5 text-xs text-red-700 dark:text-red-200">
                    {userError}
                </div>
            )}
            <PageHeading
                title={activeView === "requests" ? t("Connection requests") : t("Connections")}
                description={activeView === "requests"
                    ? t("A new perspective starts with a connection. Choose who joins your network.")
                    : t("Manage and engage with your network.")
                }
            />
            <ConnectionsTabs
                connectionsCount={connections.length}
                requestsCount={receivedRequests.length}
                activeView={activeView}
                onViewChange={(view) => setSearchParams(view === "requests" ? { tab: "requests" } : {})}
            />
            {activeView === "connections" && (
                <section>
                    <ListToolbar
                        label={connectionsLabel}
                        sortOrder={sortOrder}
                        onSortChange={setSortOrder}
                    />
                    {sortedConnections.length === 0 ? (
                        <p className="rounded-xl border border-border-subtle bg-bg-surface p-6 text-sm text-zinc-400">
                            {t("No connections yet.")}
                        </p>
                    ) : (
                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                            {sortedConnections.map((connection) => (
                                <ConnectionCard
                                    key={connection.id}
                                    person={connection.other_user}
                                    connectedDate={connection.updated_at}
                                    mutualConnections={connection.mutual_connections}
                                    onRemove={() => handleRemoveFriend(connection.other_user.id)}
                                />
                            ))}
                        </div>
                    )}
                </section>
            )}
            {activeView === "requests" && (
                <section>
                    <ListToolbar
                        label={pendingRequestsLabel}
                        sortOrder={sortOrder}
                        onSortChange={setSortOrder}
                    />
                    {receivedRequests.length === 0 ? (
                        <p className="rounded-xl border border-border-subtle bg-bg-surface p-6 text-sm text-zinc-400">
                            {t("No pending requests.")}
                        </p>
                    ) : (
                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                            {receivedRequests.map((request) => (
                                <RequestCard
                                    key={request.id}
                                    person={request.other_user}
                                    receivedDate={request.created_at}
                                    mutualConnections={request.mutual_connections}
                                    onAccept={() => updateRequestStatus(request.id, "accept")}
                                    onDecline={() => updateRequestStatus(request.id, "decline")}
                                />
                            ))}
                        </div>
                    )}

                    {sentRequests.length > 0 && (
                        <div className="mt-10">
                            <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                                {t("Sent requests ({count})", { count: sentRequests.length })}
                            </h2>
                            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                                {sentRequests.map((request) => (
                                    <div
                                        key={request.id}
                                        className="flex items-center justify-between rounded-xl border border-border-subtle bg-bg-surface px-5 py-3.5"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div
                                                aria-hidden="true"
                                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border-subtle bg-bg-elevated text-xs font-medium text-text-primary"
                                            >
                                                {request.other_user.username.slice(0, 2).toUpperCase()}
                                            </div>
                                            <div>
                                                <p className="text-sm font-medium text-text-primary">
                                                    {request.other_user.username}
                                                </p>
                                                <p className="text-[11px] text-zinc-500">{t("Pending response")}</p>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => handleCancelRequest(request.id)}
                                            className="rounded-md px-3 py-1.5 text-xs font-medium text-text-light transition-colors hover:bg-bg-elevated hover:text-text-primary"
                                        >
                                            {t("Cancel")}
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <footer className="mt-8 text-xs text-zinc-500">
                        {footerSummary}
                    </footer>
                </section>
            )}
        </div>
    );
}