
import { useI18n } from "../../i18n";

type ConnectionsTabsProps = {
    connectionsCount: number;
    requestsCount: number;
    activeView : "connections" | "requests";
    onViewChange: (view: "connections" | "requests") => void;
};

export function ConnectionsTabs({connectionsCount, requestsCount, activeView, onViewChange, } : ConnectionsTabsProps) {
    const { t } = useI18n();
    return (
        <nav
            aria-label={t("Connection views")}
            className="border-b border-border-subtle flex items-center space-x-8 text-xs font-medium"
        >
            <button
                type="button"
                aria-pressed={activeView === "connections"}
                className={`pb-3 -mb-px flex items-center transition-colors ${
                    activeView === "connections"
                        ? "text-text-primary border-b-2 border-brand font-semibold"
                        : "text-zinc-400 hover:text-zinc-200 border-b-2 border-transparent"
                }`}
                onClick={() => onViewChange("connections")}
            >
                {t("My connections")}
                <span className={`ml-1.5 ${activeView === "connections" ? "text-zinc-400" : "text-zinc-500"}`}>
                    {connectionsCount}
                </span>
            </button>
            <button
                type="button"
                aria-pressed={activeView === "requests"}
                className={`pb-3 -mb-px flex items-center transition-colors ${
                    activeView === "requests"
                        ? "text-text-primary border-b-2 border-brand font-semibold"
                        : "text-zinc-400 hover:text-zinc-200 border-b-2 border-transparent"
                }`}
                onClick={() => onViewChange("requests")}
            >
                {t("Requests")}
                <span className={`ml-1.5 ${activeView === "requests" ? "text-zinc-400" : "text-zinc-500"}`}>
                    {requestsCount}
                </span>
            </button>
        </nav>
    );
}