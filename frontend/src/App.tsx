import { useEffect } from 'react'
import { Link, Routes, Route, Outlet, Navigate } from 'react-router-dom'
import { useAuth, useAuthReady } from './api/api'
import { useInterviewCooldown } from './hooks/useInterviewCooldown'
import { startPresence } from './api/presence'
import { useI18n } from './i18n'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Resgister'
import ResetPass from './pages/Reset'
import Setting from './pages/setting'
import Privacy from './pages/Privacy'
import Terms from './pages/Terms'
import FeedPage from './pages/FeedPage'
import PostDetailPage from './pages/PostDetailPage'
import CreatePostPage from './pages/CreatePostPage'
import EditPostPage from './pages/EditPostPage'
import ExplorePage from './pages/ExplorePage'
import MessagesPage from './pages/MessagesPage'
import NotificationsPage from './pages/NotificationsPage'
import SearchPage from './pages/SearchPage'
import PublicProfilePage from './pages/PublicProfilePage'
import InterviewPage from './pages/InterviewPage'
import PendingPage from './pages/PendingPage'
import SuccessPage from './pages/SuccessPage'
import FailurePage from './pages/FailurePage'
import Sidebar from './components/ui/Sidebar'
import TopNavbar from './components/ui/TopNavbar'
import OAuthError from './pages/oauth'
import { FriendsPage } from './friends/FriendsPage'
import NotFoundPage from './pages/NotFoundPage'


// Shared chrome for the logged-in app pages: one top bar and one sidebar,
// with the current page rendered by the nested route.

function OnboardingShell() {
  return (
    <div className="min-h-screen bg-bg-base text-text-primary flex flex-col">
      <TopNavbar />
      <main className="flex-1 w-full px-4 sm:px-6">
        <Outlet />
      </main>
    </div>
  )
}

function MyProfileRed()
{
  const user = useAuth()
  if (!user)
    return <Navigate to="/login" replace />
  
  return <Navigate to={`/profile/${encodeURIComponent(user.username)}`} replace/>
}

function Shell() {
  const { t } = useI18n()
  const ready = useAuthReady()
  const user = useAuth()
  const { isFailed, isLocked, compactCountdown } = useInterviewCooldown()

  useEffect(() => {
    if (!ready || !user) return
    return startPresence(user.id)
  }, [ready, user?.id])


  if (ready) {
    if (!user) return <Navigate to="/login" replace />
    if (!user.interview_passed && !isFailed) return <Navigate to="/interview" replace />
  }


  return (
    <div className="min-h-screen bg-bg-base text-text-primary flex flex-col">
      <TopNavbar />
      <div className="flex-1 flex flex-col md:flex-row">
        <Sidebar />
        <main className="flex-1 min-w-0 px-4 sm:px-6 flex flex-col">
          {ready && isFailed && (
            <div className="mt-4 rounded-xl border border-amber-500/40 dark:border-amber-500/25 bg-amber-500/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="text-amber-900 dark:text-amber-200 font-medium">
                {t('Read-only mode: pass the verification interview to publish posts, comment, or message.')}
              </span>
              <Link
                to={isLocked ? '/interview/failed' : '/interview'}
                className="font-semibold text-amber-950 dark:text-amber-300 hover:text-text-primary underline underline-offset-2 shrink-0"
              >
                {isLocked
                  ? t('View cooldown ({time})', { time: compactCountdown })
                  : t('Retake Interview')}
              </Link>
            </div>
          )}
          {/* Pages fire their own API calls; wait for the cookie session so they
              don't all answer 401 on a fresh load. */}
          {ready ? (
            <Outlet />
          ) : (
            <p className="py-8 text-sm text-text-secondary">{t('Loading...')}</p>
          )}
        </main>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/"                   element={<Home              />}/>
      <Route path="/login"              element={<Login             />}/>
      <Route path="/register"           element={<Register          />}/>
      <Route path="/reset_pass"         element={<ResetPass         />}/>
      <Route path="/privacy"           element={<Privacy           />}/>
      <Route path="/terms"             element={<Terms             />}/>
      <Route path="/oauth-error"        element={<OAuthError        />}/>
      <Route path="/interview/failed"   element={<FailurePage       />}/>
      <Route element={<OnboardingShell />}>
        <Route path="/interview"          element={<InterviewPage     />}/>
        <Route path="/interview/pending"  element={<PendingPage       />}/>
        <Route path="/interview/success"  element={<SuccessPage       />}/>
      </Route>
      <Route element={<Shell />}>
        <Route path="/settings" element={<Setting />} />
        <Route path="/feed" element={<FeedPage />} />
        <Route path="/post/:postId" element={<PostDetailPage />} />
        <Route path="/post/:postId/edit" element={<EditPostPage />} />
        <Route path="/create" element={<CreatePostPage />} />
        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/messages" element={<MessagesPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/profile" element={<MyProfileRed />} />
        <Route path="/profile/:username" element={<PublicProfilePage />} />
        <Route path="/connections" element={<FriendsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}