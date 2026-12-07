import { nexusNavLinks } from "./navLinks";


export default function NexusHeader() {
    return (
        <header className="w-full border-b border-[#2A2B35] bg-[#0E0F13]/90 backdrop-blur-sm sticky top-0 z-50">
            <div className="max-w-7xl mx-auto px-6 md:px-12 h-20 flex items-center justify-between">
                <a href="#/"
                className="text-xl font-bold tracking-tight text-[#F4F4F7] hover:opacity-90 transition-opacity">
                    NexusLink
                </a>
                <nav aria-label="Main navigation" className="hidden md:flex items-center gap-8">
                    {nexusNavLinks.map((label) => (
                        <a 
                            key={label}
                            href="#"
                            className="text-sm font-medium text-[#9E9EA7] hover:text-[#F4F4F7] transition-colors">
                            {label}
                            </a>
                    ))}
                </nav>
            </div>
        </header>
    )
}