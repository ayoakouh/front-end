// ── NEW FILE: frontend/src/pages/RegisterPage.tsx
// ── CHANGED: abrami's pages/Resgister.tsx + components/Register.tsx merged onto our hash router.
//    Uses our NexusHeader/NexusFooter shell and our design tokens.
import { useEffect } from 'react'
import NexusHeader from '../components/layout/NexusHeader'
import NexusFooter from '../components/layout/NexusFooter'
import RegisterCom from '../components/Register'
import { useAuth } from '../api/api'
import { navigate } from '../router'

export default function RegisterPage() {
  const user = useAuth()

  useEffect(() => {
    if (user) navigate('/')
  }, [user])

  return (
    <div className="min-h-screen bg-[#0E0F13] text-[#F4F4F7] flex flex-col antialiased">
      <NexusHeader />
      <main className="flex-1 w-full max-w-[1360px] mx-auto px-8 sm:px-12 md:px-16 py-12 md:py-20 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">

          <div className="lg:col-span-7 flex flex-col justify-center pr-0 lg:pr-8">
            <span className="text-[12.5px] uppercase tracking-[0.2em] font-medium text-[#5D5E6B] mb-7 block">
              01 / Your next chapter
            </span>
            <h1 className="font-['Newsreader', Georgia, serif] text-5xl sm:text-6xl lg:text-[4.25rem] text-[#F4F4F7] font-normal leading-[1.08] tracking-tight mb-8">
              Great minds<br />deserve good<br />company.
            </h1>
            <p className="text-[15.5px] leading-relaxed text-[#9E9EA7] max-w-[480px] mb-12 font-normal">
              Bring your experience. Find your peers. Join a network where what you know matters more than who you know.
            </p>

            <div className="flex flex-col space-y-4 text-[14.5px]">
              <div className="flex items-center space-x-3 text-[#F4F4F7] font-medium">
                <span className="font-mono text-sm tracking-wider">01</span>
                <span>Create your account</span>
              </div>
              <div className="flex items-center space-x-3 text-[#5D5E6B]">
                <span className="font-mono text-sm tracking-wider">02</span>
                <span>Show your expertise in an AI interview</span>
              </div>
              <div className="flex items-center space-x-3 text-[#5D5E6B]">
                <span className="font-mono text-sm tracking-wider">03</span>
                <span>Get verified. Start contributing.</span>
              </div>
            </div>
          </div>

          <RegisterCom />

        </div>
      </main>
      <NexusFooter />
    </div>
  )
}
