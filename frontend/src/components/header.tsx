import { Link } from 'react-router-dom'

export default function Header()
{
    return (
      <header className="w-full border-b border-[#1c1f29] px-8 sm:px-12 md:px-16 py-5">
        <div className="max-w-[1360px] mx-auto flex items-center justify-between">
          <Link to="/" className="text-xl font-bold tracking-tight text-white hover:opacity-90 transition-opacity">
            @42
          </Link>
          <nav className="hidden sm:flex items-center space-x-9 text-[13.5px] text-[#9ea3b2]">
            <a className="hover:text-white transition-colors" href="#difference">The difference</a>
            <a className="hover:text-white transition-colors" href="#how-it-works">How it works</a>
            <a className="hover:text-white transition-colors" href="#community">Our community</a>
          </nav>
        </div>
      </header>
    )
  }
  
  // <header className="w-full border-b border-white/[0.06] sticky top-0 z-50 bg-[#0c0d12]/90 backdrop-blur-md">
  //     <div className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between">
  //       <Link to="/" className="text-xl font-bold tracking-tight text-white hover:text-slate-200 transition-colors">
  //         @42
  //       </Link>
  //       <nav className="flex items-center space-x-9 text-[13px] text-slate-300 font-normal">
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
