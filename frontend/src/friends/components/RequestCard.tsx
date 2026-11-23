import type {Person} from "../types/friends";
import { PersonInfo } from "./PersonInfo";

type RequestCardProps = {
    person: Person;
    receivedDate: string;
    onAccept: () => void;
    onDecline: () => void;
};

export function RequestCard({ person, receivedDate, onAccept, onDecline}: RequestCardProps) {
    return (
        <article className="rounded-xl border border-slate-700 bg-slate-900 p-5 text-left text-gray-200">
            <p className="mb-3 text-xs text-gray-400">Received {new Date(receivedDate).toLocaleDateString("en-GB")}</p>
            <PersonInfo person={person} />
            <div  className="mt-4 flex justify-end gap-2 border-t border-slate-700 pt-4">
                <button type="button"
                        className="rounded-md px-4 py-2 text-xs text-gray-300 hover:bg-slate-800"
                        onClick={onDecline}>Decline</button>
                <button type="button"
                        onClick={onAccept}
                        className="rounded-md bg-indigo-500 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-600">Accept</button>
            </div>
        </article>
    );
}




{/* <p className="mb-3 text-xs text-gray-400"> */}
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
// | text-gray-200 | Gives ordinary text a light color |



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