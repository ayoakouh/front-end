import type { Person, Friendship } from "../types/friends";

export const mockCurrentUser: Person = {
        id: 1,
        username: "ayoub"
};



export const mockPeople: Person[] = [
  mockCurrentUser,
  {
    id: 2,
    username: "Elena",
    role: "AI Ethics Researcher"
  },
  {
    id: 3,
    username: "Daniel",
    role: "Software Engineer",
    organization: "GitHub",
  },
  {
    id: 4,
    username: "Amara",
    role: "Design Director",
    organization: "Figma",
  },
  { id: 5, username: "Nora" },
];



export const mockFriendships: Friendship[] = [
  {
    id: 101,
    requester_id: 2,
    receiver_id: 1,
    status: "pending",
    created_at: "2026-11-10T09:00:00Z",
    updated_at: "2026-11-10T09:00:00Z",
  },
  {
    id: 102,
    requester_id: 1,
    receiver_id: 3,
    status: "pending",
    created_at: "2026-11-10T10:00:00Z",
    updated_at: "2026-11-10T10:00:00Z",
  },
  {
    id: 103,
    requester_id: 4,
    receiver_id: 1,
    status: "accepted",
    created_at: "2026-11-08T10:00:00Z",
    updated_at: "2026-11-09T12:00:00Z",
  },

{
  id: 104,
  requester_id: 5,
  receiver_id: mockCurrentUser.id,
  status: "pending",
  created_at: "2026-11-11T09:00:00Z",
  updated_at: "2026-11-11T09:00:00Z",
},
];


// Person[] means “an array of people.” An array holds several values inside []. Each object in this array must follow your Person type.

// mockCurrentUser adds the user we already defined, instead of writing their details again. Elena, Daniel, and Amara give us other users to connect with:

// - Elena will send you a request.
// - You will send Daniel a request.
// - Amara will be an accepted connection.

// These objects describe people. In the next step, mockFriendships will describe the relationships between those people, using their IDs.



// Friendship[] means an array of friendship records. Each object must match the Friendship type you defined.

// Notice the two kinds of IDs: 101 identifies the first request, while 2 and 1 identify the people involved. The requester is always the original sender—even after the request becomes accepted.

// The dates stay as strings. Here, created_at represents when the request was created, and updated_at represents its latest update.

// Save your file, then run the same check: