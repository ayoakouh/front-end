import { useState } from 'react'
import { Link } from 'react-router-dom'
import LanguageToggle from './ui/LanguageToggle'
import { useI18n } from '../i18n'

export default function Header()
{
    const { t } = useI18n()
    const [menuOpen, setMenuOpen] = useState(false)

    return (
      <header className="w-full border-b border-[#1c1f29] px-4 sm:px-8 md:px-12 py-4 sm:py-5">
        <div className="max-w-[1360px] mx-auto flex items-center justify-between gap-3">
          <Link to="/" className="text-xl font-bold tracking-tight text-white hover:opacity-90 transition-opacity shrink-0">
            @42
          </Link>
          <nav className="hidden md:flex items-center gap-x-9 text-[13.5px] text-[#9ea3b2]">
            <a className="hover:text-white transition-colors" href="#difference">{t('The difference')}</a>
            <a className="hover:text-white transition-colors" href="#how-it-works">{t('How it works')}</a>
            <a className="hover:text-white transition-colors" href="#community">{t('Our community')}</a>
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageToggle />
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={t('Toggle navigation menu')}
              aria-expanded={menuOpen}
              className="md:hidden p-2 rounded-lg text-[#9ea3b2] hover:text-white hover:bg-[#1a1d27] transition-colors cursor-pointer"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                {menuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav className="md:hidden mt-4 pt-3 border-t border-[#1c1f29] flex flex-col gap-3 text-sm text-[#9ea3b2]">
            <a className="hover:text-white transition-colors py-1" href="#difference" onClick={() => setMenuOpen(false)}>{t('The difference')}</a>
            <a className="hover:text-white transition-colors py-1" href="#how-it-works" onClick={() => setMenuOpen(false)}>{t('How it works')}</a>
            <a className="hover:text-white transition-colors py-1" href="#community" onClick={() => setMenuOpen(false)}>{t('Our community')}</a>
          </nav>
        )}
      </header>
    )
  }
  
  // <header className="w-full border-b border-white/[0.06] sticky top-0 z-50 bg-[#0c0d12]/90 backdrop-blur-md">
  //     <div className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between">
  //       <Link to="/" className="text-xl font-bold tracking-tight text-white hover:text-slate-200 transition-colors">
  //         @42
  //       </Link>
  //       <nav className="flex items-center gap-x-9 text-[13px] text-slate-300 font-normal">
  //         {/* <a className="hover:text-white transition-colors" href="/about">ABOUT</a> */}
  //         {/* <a className="hover:text-white transition-colors" href="#difference">The difference</a> */}
  //         {/* <a className="hover:text-white transition-colors" href="#how-it-works">How it works</a> */}
  //         {/* <a className="hover:text-white transition-colors" href="#community">Our community</a> */}
  //       </nav>
  //     </div>
  //   </header>

      {/* <header className="w-full border-b border-[#1b1e26] bg-[#0e1015]"> */}
        {/* <div className="max-w-[1240px] mx-auto px-6 lg:px-12 h-20 flex items-center justify-center"> */}
          {/* <Link to="/" className="text-white font-semibold text-lg tracking-tight hover:text-gray-500 transition-colors"> */}
            {/* @42 */}
          {/* </Link> */}
        {/* </div> */}
      {/* </header> */}
