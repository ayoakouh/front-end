

export type Person = {
    id: number;
    username: string;
    role?: string;
    organization?: string;
    expertise?: string | null;
    avatar_url?: string | null;
    verified?: boolean;
    bio?: string | null
};


export type Friendship = {
    id: number;
    requester_id: number;
    receiver_id: number;
    status: "pending" | "accepted" | "declined";
    created_at: string;
    updated_at: string;
};

export type FriendshipListItem = Friendship & {
    other_user: Person;
    mutual_connections?: number;
};
// Understand the fields:

// - Person.id identifies a user.
// - Friendship.id identifies a relationshnextip or request.
// - requester_id identifies the person who sent the request.
// - receiver_id identifies the person who received it.
// - status accepts only those three strings.
// - ? means optional: a person can exist without a role or organization.
// - Dates are strings because JSON API responses return dates as text.

// export allows other files to import these types. The friendship fields match your current backend.