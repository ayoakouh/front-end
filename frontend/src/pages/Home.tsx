import { Navigate } from 'react-router-dom'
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
  if (ready && user)
    return <Navigate to={user.interview_passed ? '/feed' : '/interview'} replace />

  return (
    <div className="min-h-screen bg-[#0c0d12] text-slate-200 antialiased selection:bg-indigo-600 selection:text-white">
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