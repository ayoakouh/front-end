import { Navigate } from 'react-router-dom'
import Header from '../components/header'
import Footer from '../components/footer'
import LoginCom from '../components/login/LoginCom'
import LoginHero from '../components/login/LoginHero'
import { useAuth, useAuthReady } from '../api/api'
import { useI18n } from '../i18n'

export default function Login() {
  const { t } = useI18n()
  const user = useAuth()
  const ready = useAuthReady()

  if (!ready) {
    return (
      <div className="min-h-screen bg-[#0c0d12] flex items-center justify-center text-gray-400">
        {t('Checking session...')}
      </div>
    )
  }

  if (user)
    return <Navigate to={user.interview_passed ? '/feed' : '/interview'} replace />

  return (
    <div className="min-h-screen bg-[#0c0d12] flex flex-col justify-between selection:bg-indigo-500 selection:text-white antialiased">
      <Header />
      <main className="flex-grow flex items-center py-12 lg:py-20">
        <div className="max-w-[1240px] w-full mx-auto px-6 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          <LoginHero />
          <LoginCom />
        </div>
      </main>
      <Footer />
    </div>
  )
}