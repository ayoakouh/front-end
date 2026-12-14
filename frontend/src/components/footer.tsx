import { Link } from 'react-router-dom'
import { useI18n } from '../i18n'

export default function Footer()
{
    const { t } = useI18n()

    return (
        <footer className="w-full border-t border-border-subtle bg-bg-surface mt-auto py-8">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex flex-col space-y-1.5">
            <span className="text-text-primary font-semibold text-base tracking-tight">Verity</span>
            <p className="text-xs text-text-muted">
              © {new Date().getFullYear()} Verity. {t('Knowledge deserves better.')}
            </p>
          </div>
          <nav className="flex flex-wrap items-center gap-x-8 gap-y-2 text-xs font-medium text-text-secondary">
            <Link to="/privacy" className="hover:text-text-primary transition-colors">{t('Privacy Policy')}</Link>
            <Link to="/terms" className="hover:text-text-primary transition-colors">{t('Terms of Service')}</Link>
          </nav>
        </div>
      </footer>
    )
}


      // <footer className="w-full border-t border-border-subtle px-8 sm:px-12 md:px-16 py-8 mt-auto">
      //   <div className="max-w-[1360px] mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
      //     <div>
      //       <div className="text-[15px] font-bold tracking-tight text-text-primary mb-1">
      //         @42
      //       </div>
      //       <p className="text-[12.5px] text-[#696f80]">
      //         © 2026 FD Transcendence. Knowledge deserves better.
      //       </p>
      //     </div>
      //     <nav className="flex items-center gap-x-9 text-[13px] text-text-secondary">
      //       <a className="hover:text-text-primary transition-colors" href="#difference">The difference</a>
      //       <a className="hover:text-text-primary transition-colors" href="#how-it-works">How it works</a>
      //       <a className="hover:text-text-primary transition-colors" href="#community">Community</a>
      //     </nav>
      //   </div>
      // </footer>