import { useI18n } from "../../i18n";

type PageHeadingProps = {
    title: string;
    description: string;
};

export function PageHeading({title, description} : PageHeadingProps) {
    const { t } = useI18n();
    return (
        <header>
            <p className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase mb-2">
                {t("YOUR NETWORK")}
            </p>
            <h1 className="font-['Newsreader',Georgia,serif] text-3xl font-semibold text-zinc-100 tracking-tight mb-2">
                {title}
            </h1>
            <p className="text-sm text-zinc-400 mb-6">{description}</p>
        </header>
    );
}