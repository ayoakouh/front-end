import type { Person } from "../types/friends";

export type PersonInfoProps = {
    person: Person;
};

export function PersonInfo({ person }: PersonInfoProps) {
  const initials = person.username.slice(0, 2).toUpperCase();

  return (
    <div className="flex items-center gap-3">
      <div
        aria-hidden="true"
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-sm font-semibold text-white"
      >
        {initials}
      </div>

      <div>
        <h2 className="text-sm font-semibold text-white">
          {person.username}
        </h2>

        <p className="mt-1 text-xs leading-relaxed text-gray-400">
          {person.role}
          {person.role && person.organization && " · "}
          {person.organization}
        </p>
      </div>
    </div>
  );
}
// export function PersonInfo({ person }: PersonInfoProps) {
//     return (
//         <div>
//             <p className="bg-red-500 p-4 text-2xl text-white">
//             {person.username}
//             </p>

//             {person.role && (
//                 <p className="mt-1 text-xs text-gray-400">
//                 {person.role}
//                 </p>
//             )}

//             {person.organization && (
//                 <p className="text-xs text-gray-400">
//                 {person.organization}
//                 </p>
//             )}
//         </div>

// );
// }
// <div>
//     <p>{person.username}</p>
//     {person.role && <p>{person.role}</p>}
//     {person.organization && <p>{person.organization}</p>}
// </div>
