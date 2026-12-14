import { useI18n } from "../../i18n";

type ListToolbarProps = {
    label: string;
    sortOrder: "newest" | "oldest";
    onSortChange: (order: "newest" | "oldest") => void;
};

export function ListToolbar({ label, sortOrder, onSortChange }: ListToolbarProps) {
    const { t } = useI18n();
    return (
        <div className="flex items-center justify-between py-4 text-xs text-zinc-400">
            <span className="font-medium text-text-light">
                {label}
            </span>
            <label className="flex items-center gap-1.5">
                <span className="sr-only">{t("Sort by")}</span>
                <select
                    aria-label={t("Sort by")}
                    value={sortOrder}
                    onChange={(e) => onSortChange(e.target.value as "newest" | "oldest")}
                    className="cursor-pointer bg-transparent text-xs text-zinc-400 hover:text-zinc-200 focus:outline-none transition-colors"
                >
                    <option value="newest" className="bg-bg-surface text-zinc-200">
                        {t("Newest first")}
                    </option>
                    <option value="oldest" className="bg-bg-surface text-zinc-200">
                        {t("Oldest first")}
                    </option>
                </select>
            </label>
        </div>
    );
}