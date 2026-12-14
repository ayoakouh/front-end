import { useEffect } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import Header from '../components/header'
import Footer from '../components/footer'
import HeroSection from '../components/home/HeroSct'
import FeaturesSection from '../components/home/FeatSct'
import HowItWorksSection from '../components/home/HowSec'
import TestimonialsSection from '../components/home/OtherSec'
import { useAuth, useAuthReady } from '../api/api'

export default function Home() {
  const user = useAuth()
  const ready = useAuthReady()
  const { hash } = useLocation()
  // SPA navigations from other pages don't trigger the browser's hash scroll
  useEffect(() => {
    if (hash) document.querySelector(hash)?.scrollIntoView()
  }, [hash])
  if (ready && user)
    return <Navigate to={(user.interview_passed || user.interview_status === 'failed') ? '/feed' : '/interview'} replace />

  return (
    <div className="min-h-screen bg-bg-base text-text-primary antialiased selection:bg-brand selection:text-white">
      <Header />
      <main>
        <HeroSection />
        <FeaturesSection />
        <HowItWorksSection />
        <TestimonialsSection />
      </main>
      <Footer />
    </div>
  )
}