import { RequestCard } from "./components/RequestCard";
import { ConnectionCard } from "./components/ConnectionCard";
import { PageHeading } from "./components/PageHeading";
import { ConnectionsTabs } from "./components/ConnectionsTabs";
import { ListToolbar } from "./components/ListToolbar";
import { useState, useEffect } from "react";
import { getCurrentUser, getConnections, getIncomingrequests,
removeFriend,  sendFriendRequest, respondToFriendrequests,
getOutgoingRequests, cancelFriendRequest} from "./api";
import type { Person } from "./types/friends";
import type { FriendshipListItem } from "./types/friends";

export function FriendsPage()
{
    const [connections, setConnections] = useState<FriendshipListItem[]>([]);
    const [friendships, setFriendships] = useState<FriendshipListItem[]>([]);
    const [sentRequests, setSentRequests] = useState<FriendshipListItem[]>([]);
    const [activeView, setActiveView] = useState<"connections" | "requests">("connections");

    const [currentUser, setCurrentUser] = useState<Person | null>(null);
    const [userError, setUserError] = useState("");
    // const [receiverId, setReceiverId] = useState("");
    // const [sending, setSending] = useState(false);
    // const [sendMessage, setSendMessage] = useState("");
    
    async function loadSentRequests() {
        try {
            setSentRequests(await getOutgoingRequests());
        } catch {
            setUserError("Could not load sent requests, Refresh to try again.");
        }
    }
    useEffect(() => {
        getCurrentUser().then(setCurrentUser).catch(() =>
            setUserError("Could not load your account"));
        getConnections().then(setConnections)
        .catch((error) => console.error("Could not load connections: ", error));
        getIncomingrequests().then(setFriendships)
        .catch((error) => console.error("Could not load incoming requests:", error));
        void loadSentRequests();
    }, []);
    const receivedRequests = friendships.filter(
        (friendship) =>
        friendship.status === "pending"
    );
    async function updateRequestStatus(requestId: number, action: "accept" | "decline") {
        try{
            await respondToFriendrequests(requestId, action);
        }
        catch {
            setUserError(`Could not ${action} the request. Please try again.`);
            return;
        }
        setUserError("");
        setFriendships((current) => current.filter((request) => request.id !== requestId));
        if (action === "accept") {
            try {
                setConnections(await getConnections());
            } catch {
                setUserError("Request accepted, Refresh to see your updated connections.");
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
            setUserError("Could not remove friend. Please try again.");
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
            setUserError("Could not cancel the request. Pleas try again.");
        }
    }
    return (
        <div className="min-h-screen bg-slate-950 p-6 text-gray-200">
            <p>{userError || (currentUser ? `Signed in as ${currentUser.username}` : "Loading account…")}</p>
        <PageHeading   title={activeView === "requests" ? "Connection requests" : "Connections"}
        description={activeView === "requests"
        ? "A new perspective starts with a connection. Choose who joins your network."
        : "Manage and engage with your network."
        }/>
        <ConnectionsTabs connectionsCount={connections.length}
            requestsCount={receivedRequests.length}
            activeView={activeView}
            onViewChange={setActiveView}/>
        {activeView === "connections" && connections.length === 0 && (
            <p className="rounded-xl border border-slate-700 p-5 text-sm text-gray-400">
                No Connections yet
            </p>
        )}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
     {activeView === "connections" &&
        connections.map((connection) => (
            <ConnectionCard
                key={connection.id}
                person={connection.other_user}
                connectedDate={connection.updated_at}
                onRemove={() => handleRemoveFriend(connection.other_user.id)}
            />
        ))}

        </div>
        {activeView === "requests" && (
        <section>
                <ListToolbar count={receivedRequests.length} label="pending requests"/>
                {receivedRequests.length == 0 && (
                    <p className="rounded-xl border border-slate-700 p-5 text-sm text-gray-400">
                        No pending requests
                    </p>
                )}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {receivedRequests.map((request) => (
                    <RequestCard key={request.id} person={request.other_user} receivedDate={request.created_at}
                        onAccept={() => updateRequestStatus(request.id, "accept")}
                        onDecline={() => updateRequestStatus(request.id, "decline")}/>
                    )
                )}
                </div>
                <h2> Sent Requests</h2>
                {sentRequests.length === 0 ? (
                    <p>No sent requests.</p>
                ) : (
                    <ul>
                        {sentRequests.map((request) => (
                            <li key={request.id}>
                                <span>{request.other_user.username}</span>
                                <button type="button" onClick={() => handleCancelRequest(request.id)}>
                                    Cancel
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
        </section>
        )}
        </div>
    );
}
