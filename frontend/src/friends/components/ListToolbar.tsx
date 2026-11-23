type ListToolbarProps = {
    count: number;
    label: string;
};

export function ListToolbar({count, label, } : ListToolbarProps)
{
    return (
        <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-xs text-gray-300">
                {count} {label}
            </p>
            <label className="flex items-center gap-2 text-xs text-gray-400">
                sort by
                <select className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-gray-200">
                    <option value="newest">
                        Newest first
                    </option>
                    <option value="oldest">
                        Oldest first
                    </option>
                </select>
            </label>
        </div>
    );
}