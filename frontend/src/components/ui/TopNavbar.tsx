import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { logout, useAuth, useAuthReady } from '../../api/api'
import { useI18n } from '../../i18n'
import Avatar from '../Avatar'
import LanguageToggle from './LanguageToggle'
import ThemeToggle from './ThemeToggle'
import SearchBar from './SearchBar'

export default function TopNavbar() {
    const { t } = useI18n()
    const user = useAuth()
    const authReady = useAuthReady()
    // const navigate = useNavigate()
    const [menuOpen, setMenuOpen] = useState(false)
    const menuRef = useRef<HTMLDivElement>(null)

    // Close the menu when clicking anywhere outside of it
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setMenuOpen(false)
            }
        }
        document.addEventListener("mousedown", handleClickOutside)
        return () => document.removeEventListener("mousedown", handleClickOutside)
    }, [])

    const handleLogout = () => void logout()
    // const handleLogout = () => {
    //     setAccessToken(null)
    //     setCurrentUser(null)
    //     navigate('/login')
    // }

    return (
        <header className="h-16 border-b border-border-subtle bg-bg-surface/95 backdrop-blur-sm sticky top-0 z-50 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">

            {/* Logo */}
            {/* <div className="flex items-center shrink-0">
                <Link to="/feed" dir="ltr" className="text-text-primary text-base tracking-tight flex items-center gap-x-1 hover:opacity-90 transition">
                    <span className="font-bold tracking-tight">FD</span>
                    <span className="hidden sm:inline font-bold tracking-tight">/</span>
                    <span className="hidden sm:inline font-normal text-text-light">transcendence</span>
                </Link>
            </div> */}

            <Link to="/feed" className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-text-primary hover:opacity-90 transition-opacity shrink-0">
            <svg
              className="w-7 h-7 shrink-0"
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="verity-grad" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="var(--color-brand-start)" />
                  <stop offset="100%" stopColor="var(--color-brand-end)" />
                </linearGradient>
              </defs>
              <path
                d="M6.5 7.5L16 25.5L25.5 7.5H20.5L16 16.5L11.5 7.5H6.5Z"
                fill="url(#verity-grad)"
              />
              <path
                d="M16 16.5L20.5 7.5H25.5L16 25.5V16.5Z"
                fill="white"
                fillOpacity="0.18"
              />
            </svg>
            <span className="hidden sm:inline">Verity</span>
          </Link>

            {/* Global Search */}
            <SearchBar />

            {/* Avatar and Dropdown */}
            <div className="flex items-center gap-x-1.5 sm:gap-x-5 relative shrink-0" ref={menuRef}>

                <ThemeToggle />
                <LanguageToggle />

                {/* Clicking the avatar toggles the menu */}
                {!authReady ? (<div
                    aria-hidden="true"
                    className="w-8 h-8 rounded-full bg-bg-elevated animate-pulse"
                />
                ): user ? (<button
                        onClick={() => setMenuOpen(!menuOpen)}
                        className="focus:outline-none rounded-full ring-2 ring-transparent hover:ring-brand transition-all"
                    >
                        <Avatar name={user?.username} src={user?.avatar_url} size="w-8 h-8" />
                    </button>) : null
                }

                {/* The Dropdown Menu */}
                {menuOpen && user && (
                    <div className="absolute top-12 end-0 w-48 bg-bg-surface border border-border-subtle rounded-md shadow-lg py-1 z-50 animate-in fade-in slide-in-from-top-2 duration-200">

                        {/* User Info Header */}
                        <div className="px-4 py-2 border-b border-border-subtle">
                            <p className="text-sm text-text-primary font-medium truncate"><bdi>{user.username}</bdi></p>
                            <p className="text-xs text-text-muted truncate"><bdi>{user.email}</bdi></p>
                        </div>

                        {/* Links */}
                        <Link
                            to="/profile"
                            onClick={() => setMenuOpen(false)}
                            className="block px-4 py-2 text-sm text-text-secondary hover:bg-bg-elevated hover:text-text-primary transition-colors"
                        >
                            {t('View Profile')}
                        </Link>
                        <Link
                            to="/settings"
                            onClick={() => setMenuOpen(false)}
                            className="block px-4 py-2 text-sm text-text-secondary hover:bg-bg-elevated hover:text-text-primary transition-colors"
                        >
                            {t('Settings')}
                        </Link>

                        {/* Logout Button */}
                        <button
                            onClick={handleLogout}
                            className="block w-full text-start px-4 py-2 text-sm text-red-600 hover:bg-bg-elevated hover:text-red-700 transition-colors border-t border-border-subtle mt-1 pt-2"
                        >
                            {t('Log out')}
                        </button>
                    </div>
                )}
            </div>
        </header>
    )
}