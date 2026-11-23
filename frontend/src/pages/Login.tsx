import { useState, useEffect, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Footer from "../components/footer"
import Header from "../components/header"
import LoginCom from '../components/login'
import {api, setAccessToken} from '../utils/api'

export default function Login() {
  const [checkingAuth, setCheckingAuth] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    let isMounted = true
    // try change isMonted with AbortController

//    fetch('/auth/me', { credentials: 'include' })

    api('/auth/me').then((res) => {
        if (res.ok && isMounted) {
          navigate('/profile')
        } else if (isMounted) {
          setCheckingAuth(false) 
        }
      })
      .catch(() => {
        if (isMounted)
		setCheckingAuth(false)
      })

    return () => { isMounted = false }
  }, [navigate])

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#0e1015] flex items-center justify-center text-gray-400">
        Checking session...
      </div>
    )
  }


  return (
    <div className="min-h-screen flex flex-col justify-between selection:bg-indigo-500 selection:text-white antialiased">
    <Header />
      <main className="flex-grow flex items-center py-12 lg:py-20">
        <div className="max-w-[1240px] w-full mx-auto px-6 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          <section className="lg:col-span-7 flex flex-col justify-center pr-0 lg:pr-12">
            <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-gray-400 mb-6">
              YOUR COMMUNITY IS WAITING
            </p>
            <h1 className="font-serif text-5xl md:text-6xl lg:text-[68px] leading-[1.08] font-normal text-white mb-8 tracking-[-0.015em]">
              Good<br />conversations<br />don’t end here.
            </h1>
            <p className="text-gray-400 text-[15px] sm:text-base leading-relaxed max-w-lg mb-10">
              Pick up where you left off. Fresh perspectives, familiar minds, and ideas worth your time.
            </p>
          </section>

         <LoginCom />
         
        </div>
      </main>
      <Footer />
    </div>
  )
}
