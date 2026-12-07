import type { FriendshipListItem, Person } from  "./types/friends";
// import type { Friendship } from "./types/friends";
import { api } from "../api/api";

export async function getCurrentUser(): Promise<Person> {
    const response = await api("/auth/me");
    if(!response.ok)
        throw new Error(`Failed to fetch current user (${response.status})`);
    const user: Person = await response.json();
    return user;
}

export async function getConnections(): Promise<FriendshipListItem[]> {
    const response = await api("/friends");
    if(!response.ok)
        throw new Error(`Failed to fetch Connections (${response.status})`);
    const connections: FriendshipListItem[] = await response.json();
    return connections;
}

export async function getIncomingrequests(): Promise<FriendshipListItem[]> {
    const response = await api("/friends/requests/incoming");
    if(!response.ok)
        throw new Error(`Failed to fetch incoming requests (${response.status})`);
    const requests: FriendshipListItem[] = await response.json();
    return requests;
}

export async function respondToFriendrequests(
    requestId: number,
    action: "accept" | "decline",
): Promise<void> {
    const response = await api(`/friends/requests/${requestId}/${action}`, {
        method: "POST",
    })
    if(!response.ok)
        throw new Error(`Could not ${action} friend request (${response.status})`);
}

export async function sendFriendRequest(receiverId: number): Promise<void> {
    const response = await api("/friends/requests", {
        method: "POST",
        headers: {"Content-type": "application/json"},
        body: JSON.stringify({receiver_id: receiverId}),
    });
    if (!response.ok) {
        throw new Error(`could not send friend request (${response.status})`);
    }
}

export async function removeFriend(otherUserId: number): Promise<void> {
    const response = await api(`/friends/${otherUserId}` , {
        method: "DELETE",
    });
    if (!response.ok) {
        throw new Error(`could not remove friend (${response.status})`);
    }
}
//pleas check this;
export async function getOutgoingRequests(): Promise<FriendshipListItem[]> {
    const response = await api("/friends/requests/outgoing");
    if (!response.ok) {
        throw new Error(`Could not load sent requests (${response.status})`);
    }
    return response.json();
}

export async function cancelFriendRequest(requestId: number): Promise<void> {
    const response = await api(`/friends/requests/${requestId}`, {
        method: "DELETE",
    });
    if (!response.ok) {
        throw new Error(`Could not cancel friend request (${response.status})`);
    }
}

export async function getUser(userId: number): Promise<Person>
{
	const response = await api(`/auth/users/${userId}`);
	if (!response.ok)
		throw new Error(`Could not load that profile (${response.status})`); 
	return response.json();
}