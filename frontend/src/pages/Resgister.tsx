import { useState, type FormEvent, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import RegisterCom from '../components/Register'
import Header from '../components/header'
import Footer from '../components/footer'
import {api} from '../utils/api'

export default function Register() {
  const navigate = useNavigate()

    useEffect(() => 
    {
	    api('/auth/me').then((res) => {if (res.ok) navigate('/profile')}).catch(() => {})}, [navigate])

//      fetch('/auth/me', { credentials: 'include' }).then((res) => {
//        if (res.ok)
//          navigate('/profile') 
//      }).catch(() => {})
//    }, [navigate])


  return (
    <div className="min-h-screen bg-[#0c0d12] text-gray-200 flex flex-col font-sans antialiased">
      <Header />
      <main className="flex-1 w-full max-w-[1360px] mx-auto px-8 sm:px-12 md:px-16 py-12 md:py-20 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          
          <div className="lg:col-span-7 flex flex-col justify-center pr-0 lg:pr-8">
            <span className="text-[12.5px] uppercase tracking-[0.2em] font-medium text-[#73798a] mb-7 block">
              01 / YOUR NEXT CHAPTER
            </span>
            <h1 className="font-serif text-5xl sm:text-6xl lg:text-[4.25rem] text-[#f7f7f8] font-normal leading-[1.08] tracking-tight mb-8">
              Great minds<br />deserve good<br />company.
            </h1>
            <p className="text-[15.5px] leading-relaxed text-[#8f96a7] max-w-[480px] mb-12 font-normal">
              Bring your experience. Find your peers. Join a network where what you know matters more than who you know.
            </p>
            
            <div className="flex flex-col space-y-4 text-[14.5px]">
              <div className="flex items-center space-x-3 text-white font-medium">
                <span className="text-[#f7f7f8] font-mono text-sm tracking-wider">01</span>
                <span>Create your account</span>
              </div>
              <div className="flex items-center space-x-3 text-[#585c6c]">
                <span className="font-mono text-sm tracking-wider">02</span>
                <span>Show your expertise in an AI interview</span>
              </div>
              <div className="flex items-center space-x-3 text-[#585c6c]">
                <span className="font-mono text-sm tracking-wider">03</span>
                <span>Get verified. Start contributing.</span>
              </div>
            </div>
          </div>
          
            <RegisterCom />
          
        </div>
      </main>
        <Footer />
    </div>
  )
}
