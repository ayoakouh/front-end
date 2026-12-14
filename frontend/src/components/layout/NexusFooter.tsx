import { nexusNavLinks } from "./navLinks";
import { useI18n } from "../../i18n";

export default function NexusFooter() {
    const { t } = useI18n();
    return (
        <footer className="w-full border-t border-border-subtle mt-auto">
            <div className="max-w-7xl mx-auto px-6 md:px-12 py-10 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-center sm:text-left">
                    <span className="text-base font-bold tracking-tight text-text-primary">
                        NexusLink
                    </span>
                    <span className="text-xs sm:text-sm text-text-muted">
                        © 2026 FD Transcendence. {t('Knowledge deserves better.')}
                    </span>
                </div>
                <nav aria-label={t('Footer navigation')}>
                    <ul className="flex items-center gap-8">
                        {nexusNavLinks.map((label) => (
                            <li key={label}>
                                <a
                                    href="#"
                                    className="text-xs sm:text-sm text-text-secondary hover:text-text-primary transition-colors"    
                                >
                                {t(label)}
                                </a>
                            </li>
                        ))}
                    </ul>
                </nav>
            </div>
        </footer>
    )
}