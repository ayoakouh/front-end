import { nexusNavLinks } from "./navLinks";

export default function NexusFooter() {
    return (
        <footer className="w-full border-t border-[#2A2B35] mt-auto">
            <div className="max-w-7xl mx-auto px-6 md:px-12 py-10 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-center sm:text-left">
                    <span className="text-base font-bold tracking-tight text-[#F4F4F7]">
                        NexusLink
                    </span>
                    <span className="text-xs sm:text-sm text-[#5D5E6B]">
                        © 2026 FD Transcendence. Knowledge deserves better.
                    </span>
                </div>
                <nav aria-label="Footer navigatio">
                    <ul className="flex items-center gap-8">
                        {nexusNavLinks.map((label) => (
                            <li key={label}>
                                <a
                                    href="#"
                                    className="text-xs sm:text-sm text-[#9E9EA7] hover:text-[#F4F4F7] transition-colors"    
                                >
                                {label}
                                </a>
                            </li>
                        ))}
                    </ul>
                </nav>
            </div>
        </footer>
    )
}