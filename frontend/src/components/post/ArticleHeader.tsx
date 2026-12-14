import CategoryLabel from "../ui/CategoryLabel";
import { useI18n } from "../../i18n";

type ArticleHeaderProps = {
    topic: string
    createdAtLabel: string
    readMinutes: number
}


export default function ArticleHeader({
    topic,
    createdAtLabel,
    readMinutes,
}: ArticleHeaderProps) {
    const { t } = useI18n()

    return (
        <div className="flex flex-wrap items-center justify-between gap-2">
            <CategoryLabel>{t(topic)}</CategoryLabel>

            <div className="flex items-center gap-2 text-xs text-text-muted">
                <span>{createdAtLabel}</span>
                <span aria-hidden="true">.</span>
                <span>{readMinutes} {t('min read')}</span>
            </div>
        </div>
    )
}

