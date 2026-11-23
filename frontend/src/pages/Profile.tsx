import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {api, setAccessToken} from '../utils/api'


type User = {
  id: number
  username: string
  email: string
}

export default function Profile() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState(false) 
  const navigate = useNavigate()

      useEffect(() => {
    let isMounted = true

//    fetch('/auth/me', { credentials: 'include' })
      api('/auth/me').then((res) => {
        if (res.status === 401) {
          if (isMounted) navigate('/login')
          return null
        }
        if (!res.ok) throw new Error('Server error')
        return res.json()
      })
      .then((data) => {
        if (isMounted && data) {
          setUser(data)
          setLoading(false)
        }
      })
      .catch((err) => {
        console.error("Fetch failed:", err)
        if (isMounted) {
          setAuthError(true)
          setLoading(false)
        }
      })

    return () => { isMounted = false }
  }, [navigate])

     const handleLogout = async () => {
    try {
      // await fetch('/auth/logout', { credentials: 'include' })
      await api('/auth/logout', { method: 'POST'})
//      window.location.href = '/login'
    } catch (error) {
      console.error('Failed to logout', error)
  //    window.location.href = '/login'
    }
    finally
    {
	    setAccessToken(null)
	    window.location.href = '/login'
    }
  }

    if (loading) {
    return (
      <div className="min-h-screen bg-[#0D0E12] flex items-center justify-center text-white font-sans">
        Loading profile...
      </div>
    )
  }

  if (authError || !user) {
    return (
      <div className="min-h-screen bg-[#0D0E12] flex flex-col items-center justify-center text-white font-sans gap-4">
        <p className="text-red-400">Failed to load profile. A browser extension might be blocking the request.</p>
        <button onClick={() => window.location.reload()} className="px-4 py-2 bg-[#6663FD] rounded-md text-sm font-medium hover:bg-[#5854f0]">
          Try Again
        </button>
      </div>
    )
  }

  const initials = user.username.substring(0, 2).toUpperCase()
  const handle = `@${user.username.toLowerCase().replace(/\s+/g, '')}`

  return (
    <div className="h-screen bg-[#0D0E12] text-gray-200 font-sans antialiased flex flex-col selection:bg-indigo-600 selection:text-white overflow-hidden">
      
      {/* ───────── Top Navigation Bar ───────── */}
      <header className="w-full h-14 bg-[#0D0E12] border-b border-[#1E2028] px-6 flex items-center justify-between shrink-0 z-20">
        <div className="flex items-center min-w-[200px]">
          <Link to="/" className="text-[13px] font-semibold tracking-[0.14em] text-white hover:text-gray-300 transition-colors uppercase">
            FD TRANSCENDENCE
          </Link>
        </div>
        
        <div className="flex-1 max-w-[480px] mx-4">
          <div className="relative w-full">
            <input 
              className="w-full h-9 pl-4 pr-10 text-[13px] bg-[#14161E] border border-[#232634] rounded-md text-gray-200 placeholder-[#585E72] focus:outline-none focus:border-[#3D4255] focus:ring-0 transition-colors" 
              placeholder="Search expertise, people, and ideas" 
              type="text"
            />
          </div>
        </div>

        <div className="flex items-center justify-end space-x-4 min-w-[200px]">
          <button aria-label="Notifications" className="text-gray-400 hover:text-gray-200 p-1.5 transition-colors focus:outline-none" type="button">
            <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"></path>
            </svg>
          </button>
          

          <button 
            onClick={handleLogout}
            title="Log out"
            aria-label="Open User Profile Menu" 
            className="w-8 h-8 rounded-full bg-[#1C1F2B] border border-[#2A2E3E] flex items-center justify-center text-[11px] font-semibold tracking-wider text-gray-200 hover:border-red-500 hover:text-red-400 transition-colors" 
            type="button"
          >
            {initials}
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        
        <aside className="w-60 bg-[#0D0E12] border-r border-[#1B1D25] shrink-0 hidden md:flex flex-col py-6 px-4">
          <nav className="space-y-1 flex-1">
            <a className="flex items-center gap-3 px-3 py-2 text-[13px] font-medium text-gray-400 hover:text-gray-100 rounded-md transition-colors group" href="#">
              <svg className="w-4 h-4 text-gray-400 group-hover:text-gray-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75"></path>
              </svg>
              Feed
            </a>
            <a className="flex items-center gap-3 px-3 py-2 text-[13px] font-medium text-gray-400 hover:text-gray-100 rounded-md transition-colors group" href="#">
              <svg className="w-4 h-4 text-gray-400 group-hover:text-gray-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M12 21a9 9 0 100-18 9 9 0 000 18z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75"></path>
                <path d="M14.828 9.172l-2.12 5.656-5.657 2.122 2.121-5.656 5.656-2.122z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75"></path>
              </svg>
              Explore
            </a>
            <a className="flex items-center gap-3 px-3 py-2 text-[13px] font-medium text-gray-200 bg-[#161821] rounded-md transition-colors group" href="#">
              <svg className="w-4 h-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75"></path>
              </svg>
              Connections
            </a>
            <a className="flex items-center gap-3 px-3 py-2 text-[13px] font-medium text-gray-400 hover:text-gray-100 rounded-md transition-colors group" href="#">
              <svg className="w-4 h-4 text-gray-400 group-hover:text-gray-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75"></path>
              </svg>
              Messages
            </a>
            <a className="flex items-center gap-3 px-3 py-2 text-[13px] font-medium text-gray-400 hover:text-gray-100 rounded-md transition-colors group" href="#">
              <svg className="w-4 h-4 text-gray-400 group-hover:text-gray-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75"></path>
              </svg>
              Notifications
            </a>
            <a className="flex items-center gap-3 px-3 py-2 text-[13px] font-medium text-gray-400 hover:text-gray-100 rounded-md transition-colors group" href="#">
              <svg className="w-4 h-4 text-gray-400 group-hover:text-gray-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75"></path>
                <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75"></path>
              </svg>
              Settings
            </a>
          </nav>
          
          <div className="pt-4 border-t border-[#1B1D25] mt-auto">
            <button 
              onClick={handleLogout}
              className="flex w-full items-center gap-3 px-3 py-2 text-[13px] font-medium text-red-400 hover:text-red-300 hover:bg-[#161821] rounded-md transition-colors group" 
              type="button"
            >
              <svg className="w-4 h-4 text-red-400 group-hover:text-red-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75"></path>
              </svg>
              Log out
            </button>
          </div>
        </aside>

        <main className="flex-1 overflow-y-auto px-8 lg:px-12 py-8 bg-[#0D0E12] custom-scrollbar">
          <div className="max-w-[960px] mx-auto space-y-7">
            
            <div className="flex items-baseline justify-between pt-1">
              <h1 className="text-4xl font-serif tracking-tight text-white font-normal">Your profile</h1>
              <span className="text-[11px] font-semibold tracking-[0.16em] text-gray-500 uppercase">YOUR PUBLIC PRESENCE</span>
            </div>

            <section className="bg-[#13141B] border border-[#202330] rounded-xl p-7 shadow-xl">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-5">
                  <div className="w-[72px] h-[72px] rounded-full bg-[#181A24] border border-[#2A2E3D] flex items-center justify-center shrink-0">
                    <span className="text-xl font-semibold tracking-wide text-white">{initials}</span>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h2 className="text-2xl font-serif text-white tracking-tight">{user.username}</h2>
                      <span className="inline-flex items-center justify-center text-amber-500" title="Verified Member">
                        <svg className="w-[19px] h-[19px]" fill="none" viewBox="0 0 24 24">
                          <circle cx="12" cy="12" fill="#D99B26" r="9"></circle>
                          <path d="M8.5 12.2l2.3 2.3 4.7-4.8" stroke="#13141B" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2"></path>
                        </svg>
                      </span>
                    </div>
                    <p className="text-[14px] text-gray-300 font-normal">Software Engineering</p>
                    <p className="text-[12px] text-gray-500 font-normal">{handle} · Joined October 2026</p>
                  </div>
                </div>
                <div>
                  <button className="inline-flex items-center gap-2 px-3.5 py-1.5 text-[13px] font-medium text-gray-200 bg-[#161822] hover:bg-[#1E212E] border border-[#2E3344] rounded-md transition-colors" type="button">
                    <svg className="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
                    </svg>
                    Edit profile
                  </button>
                </div>
              </div>

              <p className="mt-6 text-[13.5px] leading-relaxed text-gray-400 max-w-3xl">
                Building thoughtful software. Interested in reliable systems, clear abstractions, and the decisions behind good engineering.
              </p>

              <div className="my-5 border-t border-[#1F222F]"></div>

              <div className="flex items-center space-x-8 text-[13px]">
                <div><span className="font-bold text-gray-200">0</span><span className="text-gray-400 font-medium ml-1">posts</span></div>
                <div><span className="font-bold text-gray-200">0</span><span className="text-gray-400 font-medium ml-1">connections</span></div>
                <div><span className="font-bold text-gray-200">0</span><span className="text-gray-400 font-medium ml-1">followers</span></div>
              </div>
            </section>

            <div className="border-b border-[#212431]">
              <nav aria-label="Tabs" className="flex space-x-7">
                <a aria-current="page" className="border-b-2 border-indigo-500 pb-3 px-0.5 text-[13px] font-medium text-indigo-400 flex items-center gap-2" href="#posts">Posts</a>
                <a className="border-b-2 border-transparent pb-3 px-0.5 text-[13px] font-medium text-gray-400 hover:text-gray-300 transition-colors" href="#about">About</a>
              </nav>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-1 items-start">
              <div className="lg:col-span-2">
                <section className="bg-[#13141B] border border-[#202330] rounded-xl p-10 flex flex-col items-center justify-center text-center min-h-[340px]">
                  <div className="mb-4 text-indigo-400">
                    <svg className="w-7 h-7 mx-auto rotate-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"></path>
                    </svg>
                  </div>
                  <h3 className="text-2xl lg:text-[27px] font-serif text-white tracking-tight font-medium max-w-md">Your perspective starts here.</h3>
                  <p className="mt-2.5 text-[13px] text-gray-400 leading-relaxed max-w-sm">
                    You’ve proven your expertise. Share your first insight and give people a reason to follow your thinking.
                  </p>
                  <div className="mt-6">
                    <button className="px-5 py-2.5 rounded-md bg-[#6663FD] hover:bg-[#5854f0] text-white text-[13px] font-medium tracking-wide shadow-sm shadow-indigo-950 transition-colors duration-150" type="button">
                      Write your first post
                    </button>
                  </div>
                </section>
              </div>

              <div className="lg:col-span-1 space-y-5">
                <section className="bg-[#13141B] border border-[#202330] rounded-xl p-6">
                  <h4 className="text-[10.5px] font-semibold tracking-[0.14em] text-gray-400 uppercase">VERIFIED EXPERTISE</h4>
                  <p className="mt-3 text-[14px] font-semibold text-white">Software Engineering</p>
                  <div className="mt-2.5 flex items-center gap-1.5 text-amber-500 text-[12px] font-medium">
                    <svg className="w-4 h-4 text-amber-500" fill="currentColor" viewBox="0 0 20 20">
                      <path clipRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" fillRule="evenodd"></path>
                    </svg>
                    <span>AI interview passed</span>
                  </div>
                  <p className="mt-3 text-[12px] text-gray-400 leading-relaxed">
                    Your badge appears beside your name across posts, conversations, and connections.
                  </p>
                </section>

                <section className="bg-[#13141B] border border-[#202330] rounded-xl p-6">
                  <h4 className="text-[14px] font-semibold text-white">More than a résumé.</h4>
                  <p className="mt-2 text-[12px] text-gray-400 leading-relaxed">
                    Let your work and your writing tell the story. Your profile grows with every useful contribution.
                  </p>
                </section>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
