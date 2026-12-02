import type {Person} from "../types/friends";
import { PersonInfo } from "./PersonInfo";


type ConnectionCardProps = {
    person: Person;
    connectedDate: string;
    onRemove: () => void;
};

export function ConnectionCard({
    person, connectedDate, onRemove }: ConnectionCardProps ){
        return (
            <article className="rounded-xl border border-slate-700 bg-slate-900 p-5 text-left text-gray-200">
            <p className="mb-3 text-xs text-gray-400">
                Connected {new Date(connectedDate).toLocaleDateString("en-GB")}
            </p>
            <PersonInfo person={person} />
                <div className="mt-4 flex justify-end gap-2 border-t border-slate-700 pt-4">
                    <button type="button" 
                            className="rounded-md px-4 py-2 text-xs text-gray-300 hover:bg-slate-800">
                        Profile
                    </button>
                    <button type="button"
                        className="rounded-md bg-indigo-500 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-600">
                        Message
                    </button>
                    <button type="button" onClick={onRemove}>
                        Remove friend
                    </button>
                </div>
            </article>
        );
}