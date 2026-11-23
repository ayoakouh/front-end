export default function Footer()
{
    return (
        <footer className="w-full border-t border-[#1b1e26] bg-[#0e1015] mt-auto py-8">
        <div className="max-w-[1240px] mx-auto px-6 lg:px-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex flex-col space-y-1.5">
            <span className="text-white font-semibold text-base tracking-tight">@42</span>
            <p className="text-xs text-gray-500">
              © {new Date().getFullYear()} FD Transcendence. Knowledge deserves better.(change it later)
            </p>
          </div>
          <nav className="flex items-center space-x-8 text-xs font-medium text-gray-400">
            <a href="/Policy" className="hover:text-gray-200 transition-colors">Policy & something</a>
          </nav>
        </div>
      </footer>
    )
}


      // <footer className="w-full border-t border-[#1c1f29] px-8 sm:px-12 md:px-16 py-8 mt-auto">
      //   <div className="max-w-[1360px] mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
      //     <div>
      //       <div className="text-[15px] font-bold tracking-tight text-white mb-1">
      //         @42
      //       </div>
      //       <p className="text-[12.5px] text-[#696f80]">
      //         © 2026 FD Transcendence. Knowledge deserves better.
      //       </p>
      //     </div>
      //     <nav className="flex items-center space-x-9 text-[13px] text-[#9ea3b2]">
      //       <a className="hover:text-white transition-colors" href="#difference">The difference</a>
      //       <a className="hover:text-white transition-colors" href="#how-it-works">How it works</a>
      //       <a className="hover:text-white transition-colors" href="#community">Community</a>
      //     </nav>
      //   </div>
      // </footer>