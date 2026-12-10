import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { logout, useAuth, useAuthReady } from '../../api/api'
import { useI18n } from '../../i18n'
import Avatar from '../Avatar'
import LanguageToggle from './LanguageToggle'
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
        <header className="h-16 border-b border-[#2A2B35] bg-[#0F1015]/95 backdrop-blur-sm sticky top-0 z-50 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">

            {/* Logo */}
            <div className="flex items-center shrink-0">
                <Link to="/feed" dir="ltr" className="text-white text-base tracking-tight flex items-center gap-x-1 hover:opacity-90 transition">
                    <span className="font-bold tracking-tight">FD</span>
                    <span className="hidden sm:inline font-bold tracking-tight">/</span>
                    <span className="hidden sm:inline font-normal text-gray-300">transcendence</span>
                </Link>
            </div>

            {/* Global Search */}
            <SearchBar />

            {/* Avatar and Dropdown */}
            <div className="flex items-center gap-x-2.5 sm:gap-x-5 relative shrink-0" ref={menuRef}>

                <LanguageToggle />

                {/* Clicking the avatar toggles the menu */}
                {!authReady ? (<div
                    aria-hidden="true"
                    className="w-8 h-8 rounded-full bg-[#1A1B22] animate-pulse"
                />
                ): user ? (<button
                        onClick={() => setMenuOpen(!menuOpen)}
                        className="focus:outline-none rounded-full ring-2 ring-transparent hover:ring-indigo-500 transition-all"
                    >
                        <Avatar name={user?.username} src={user?.avatar_url} size="w-8 h-8" />
                    </button>) : null
                }

                {/* The Dropdown Menu */}
                {menuOpen && user && (
                    <div className="absolute top-12 end-0 w-48 bg-[#14151C] border border-[#2A2B35] rounded-md shadow-lg py-1 z-50 animate-in fade-in slide-in-from-top-2 duration-200">

                        {/* User Info Header */}
                        <div className="px-4 py-2 border-b border-[#2A2B35]">
                            <p className="text-sm text-white font-medium truncate"><bdi>{user.username}</bdi></p>
                            <p className="text-xs text-gray-500 truncate"><bdi>{user.email}</bdi></p>
                        </div>

                        {/* Links */}
                        <Link
                            to="/profile"
                            onClick={() => setMenuOpen(false)}
                            className="block px-4 py-2 text-sm text-gray-300 hover:bg-[#1A1B22] hover:text-white transition-colors"
                        >
                            {t('View Profile')}
                        </Link>
                        <Link
                            to="/settings"
                            onClick={() => setMenuOpen(false)}
                            className="block px-4 py-2 text-sm text-gray-300 hover:bg-[#1A1B22] hover:text-white transition-colors"
                        >
                            {t('Settings')}
                        </Link>

                        {/* Logout Button */}
                        <button
                            onClick={handleLogout}
                            className="block w-full text-start px-4 py-2 text-sm text-red-400 hover:bg-[#1A1B22] hover:text-red-300 transition-colors border-t border-[#2A2B35] mt-1 pt-2"
                        >
                            {t('Log out')}
                        </button>
                    </div>
                )}
            </div>
        </header>
    )
}