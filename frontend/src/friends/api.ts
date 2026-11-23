import type { Person } from  "./types/friends";
import type { Friendship } from "./types/friends";
import { api } from "../utils/api";

export async function getCurrentUser(): Promise<Person> {
    const response = await api("/auth/me");
    if(!response.ok)
        throw new Error(`Failed to fetch current user (${response.status})`);
    const user: Person = await response.json();
    return user;
}

export async function getConnections(): Promise<Friendship[]> {
    const response = await api("/friends");
    if(!response.ok)
        throw new Error(`Failed to fetch Connections (${response.status})`);
    const connections: Friendship[] = await response.json();
    return connections;
}

export async function getIncomingrequests(): Promise<Friendship[]> {
    const response = await api("/friends/requests/incoming");
    if(!response.ok)
        throw new Error(`Failed to fetch incoming requests (${response.status})`);
    const connections: Friendship[] = await response.json();
    return connections;
}