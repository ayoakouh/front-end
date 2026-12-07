// ── NEW FILE: frontend/src/pages/LoginPage.tsx
// ── CHANGED: abrami's pages/Login.tsx + components/login.tsx merged onto our hash router.
//    Uses our NexusHeader/NexusFooter shell and our design tokens.
import { useEffect } from 'react'
import NexusHeader from '../components/layout/NexusHeader'
import NexusFooter from '../components/layout/NexusFooter'
import LoginCom from '../components/login'
import { useAuth } from '../api/api'
import { navigate } from '../router'

export default function LoginPage() {
  const user = useAuth()

  // If a session already exists, skip the form and go to the feed.
  useEffect(() => {
    if (user) navigate('/')
  }, [user])

  return (
    <div className="min-h-screen flex flex-col bg-[#0E0F13] text-[#F4F4F7] selection:bg-[#6C63FF] selection:text-white antialiased">
      <NexusHeader />
      <main className="flex-1 flex items-center py-12 lg:py-20">
        <div className="max-w-[1240px] w-full mx-auto px-6 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          <section className="lg:col-span-7 flex flex-col justify-center pr-0 lg:pr-12">
            <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#5D5E6B] mb-6">
              Your community is waiting
            </p>
            <h1 className="font-['Newsreader', Georgia, serif] text-5xl md:text-6xl lg:text-[68px] leading-[1.08] font-normal text-[#F4F4F7] mb-8 tracking-[-0.015em]">
              Good<br />conversations<br />don&rsquo;t end here.
            </h1>
            <p className="text-[#9E9EA7] text-[15px] sm:text-base leading-relaxed max-w-lg mb-10">
              Pick up where you left off. Fresh perspectives, familiar minds, and ideas worth your time.
            </p>
          </section>

          <LoginCom />

        </div>
      </main>
      <NexusFooter />
    </div>
  )
}
