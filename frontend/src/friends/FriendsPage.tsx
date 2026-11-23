// import { PersonInfo } from "./components/PersonInfo";
import {
  mockCurrentUser,
  mockFriendships,
  mockPeople,
} from "./data/mockFriends";
import { RequestCard } from "./components/RequestCard";
import { ConnectionCard } from "./components/ConnectionCard";
import { PageHeading } from "./components/PageHeading";
import { ConnectionsTabs } from "./components/ConnectionsTabs";
import { ListToolbar } from "./components/ListToolbar";
import { useState, useEffect } from "react";
import { getCurrentUser, getConnections, getIncomingrequests } from "./api";
import type { Person } from "./types/friends";

export function FriendsPage()
{
    const [friendships, setFriendships] = useState(mockFriendships);
    const [activeView, setActiveView] = useState<"connections" | "requests">("connections");

    const [currentUser, setCurrentUser] = useState<Person | null>(null);
    const [userError, setUserError] = useState("");
    useEffect(() => {
        getCurrentUser().then(setCurrentUser).catch(() =>
            setUserError("Could not load your account"));
        getConnections().then((connections) => console.log("My Connections:", connections))
        .catch((error) => console.error("Could not load connections: ", error));
        getIncomingrequests().then((requests) => console.log("Incoming requests:", requests))
        .catch((error) => console.error("Could not load incoming requests:", error));
    }, []);
    const receivedRequests = friendships.filter(
        (friendship) =>
        friendship.status === "pending" &&
        friendship.receiver_id === mockCurrentUser.id
    );
    const acceptedFriendships = friendships.filter(
        (friendship) =>
        friendship.status === "accepted" && (friendship.requester_id === mockCurrentUser.id ||
            friendship.receiver_id === mockCurrentUser.id)
    );
    function updateRequestStatus(requestId: number,status: "accepted" | "declined") {
  const acceptedAt = new Date().toISOString();

  setFriendships((current) =>
    current.map((friendship) => {
      if (friendship.id !== requestId) return friendship;

      return {
        ...friendship,
        status: status,
        updated_at: acceptedAt,
      };
    })
  );
}

    return (
        <div className="min-h-screen bg-slate-950 p-6 text-gray-200">
            <p>{userError || (currentUser ? `Signed in as ${currentUser.username}` : "Loading account…")}</p>
        <PageHeading   title={activeView === "requests" ? "Connection requests" : "Connections"}
        description={activeView === "requests"
        ? "A new perspective starts with a connection. Choose who joins your network."
        : "Manage and engage with your network."
    }/>
        <ConnectionsTabs connectionsCount={acceptedFriendships.length}
            requestsCount={receivedRequests.length}
            activeView={activeView}
            onViewChange={setActiveView}/>
        {activeView === "connections" && acceptedFriendships.length === 0 && (
            <p className="rounded-xl border border-slate-700 p-5 text-sm text-gray-400">
                No Connections yet
            </p>
        )}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
     {activeView === "connections" &&
        acceptedFriendships.map((friendship) => {
            const otherUserId =
            friendship.requester_id === mockCurrentUser.id
                ? friendship.receiver_id
                : friendship.requester_id;
            const person = mockPeople.find((person) => person.id === otherUserId);

            if (!person) return null;

            return (
            <ConnectionCard
                key={friendship.id}
                person={person}
                connectedDate={friendship.updated_at}
            />
            );
        })}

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
                {receivedRequests.map((request) => {
                    const sender = mockPeople.find(
                    (person) => person.id === request.requester_id
                    );
                    return sender ? (
                    <RequestCard key={request.id} person={sender} receivedDate={request.created_at}
                        onAccept={() => updateRequestStatus(request.id, "accepted")}
                        onDecline={() => updateRequestStatus(request.id, "declined")}/>
                    ) : null;
                })}
                </div>
        </section>
        )}
        </div>
    );
}
