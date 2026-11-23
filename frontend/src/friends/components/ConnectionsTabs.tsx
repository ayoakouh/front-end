
type ConnectionsTabsProps = {
    connectionsCount: number;
    requestsCount: number;
    activeView : "connections" | "requests";
    onViewChange: (view: "connections" | "requests") => void;
};

export function ConnectionsTabs({connectionsCount, requestsCount, activeView, onViewChange, } : ConnectionsTabsProps) {
    return (
        <nav aria-label="Connection views"
            className="mb-6 flex gap-6 border-b border-slate-700">
            <button type="button" aria-pressed={activeView === "connections"} className={`border-b-2 pb-3 text-sm font-medium ${
            activeView === "connections"
                ? "border-indigo-500 text-white"
                : "border-transparent text-gray-400 hover:text-white"
            }`}
                onClick={() => onViewChange("connections")}>
                My Connections
                <span className="ml-2 text-xs text-gray-400"> {connectionsCount}</span>
            </button>
            <button type="button" aria-pressed={activeView === "requests"} className={`border-b-2 pb-3 text-sm font-medium ${
            activeView === "requests"
                ? "border-indigo-500 text-white"
                : "border-transparent text-gray-400 hover:text-white"
            }`}
                onClick={() => onViewChange("requests")}>
                Requests
                <span className="ml-2 text-xs text-gray-400"> {requestsCount} </span>
            </button>
        </nav>
    );
}