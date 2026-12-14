import type { ReactNode } from 'react'
import Header from '../components/header'
import Footer from '../components/footer'
import { useI18n } from '../i18n'

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mt-8">
    <h2 className="text-lg font-semibold text-text-primary">{title}</h2>
    <div className="mt-2 space-y-3 text-sm leading-relaxed text-text-secondary">{children}</div>
  </section>
)

export default function Privacy() {
  const { t } = useI18n()

  return (
    <div className="min-h-screen bg-bg-base text-text-primary antialiased selection:bg-brand selection:text-white">
      <Header />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-semibold tracking-tight text-text-primary">{t('Privacy Policy')}</h1>
        <p className="mt-2 text-sm text-text-muted">{t('Last updated: 8 December 2026')}</p>

        <p className="mt-6 text-sm leading-relaxed text-text-secondary">
          {t('Verity is a student project built for the 42 curriculum. This page explains what data the application stores, why it needs it, and how you can remove it.')}
        </p>

        <Section title={t('1. Data we collect')}>
          <p>
            <span className="text-text-primary">{t('Account data:')}</span>{' '}
            {t('username, email address, a bcrypt hash of your password, and — if you sign in with Google — your Google account ID and verified email address. You may also upload an avatar image.')}
          </p>
          <p>
            <span className="text-text-primary">{t('Content you create:')}</span>{' '}
            {t('posts, comments, likes, friend requests, conversations, direct messages and notifications.')}
          </p>
          <p>
            <span className="text-text-primary">{t('Verification interview:')}</span>{' '}
            {t('the field you select, the generated questions, your answers, and the pass/fail result. Answers are sent to an AI model for evaluation (see section 4).')}
          </p>
          <p>
            <span className="text-text-primary">{t('Security data:')}</span>{' '}
            {t('expiry timestamps and hashed one-time codes for password reset and account deletion, and an encrypted authenticator secret if you enable two-factor authentication. Rate limiting is applied in memory to your IP address on sign-in, registration, posting, search, chat and interview requests, and is not stored in the database.')}
          </p>
        </Section>

        <Section title={t('2. How we use your data')}>
          <p>
            {t('We use your data to create and secure your account, publish and display your content, deliver messages and notifications, run the verification interview, and send the emails you request (password reset, account deletion, two-factor codes). We do not sell your data, show advertising, or use third-party analytics or tracking.')}
          </p>
        </Section>

        <Section title={t('3. Cookies and local storage')}>
          <p>
            {t("When you sign in, the server issues a short-lived access token that the frontend keeps in memory (not in local storage) and an HttpOnly refresh cookie scoped to /auth, so you stay signed in. The frontend stores your language preference in your browser's local storage. No advertising or analytics cookies are used.")}
          </p>
        </Section>

        <Section title={t('4. Third-party services')}>
          <p>
            <span className="text-text-primary">{t('Google OAuth:')}</span>{' '}
            {t("if you choose Google sign-in, Google shares your basic profile and verified email with us. Google's own privacy policy applies to that exchange.")}
          </p>
          <p>
            <span className="text-text-primary">{t('Cloudflare Workers AI:')}</span>{' '}
            {t("interview questions and your answers are sent to Cloudflare's AI API to grade the interview. Do not include sensitive personal information in your answers.")}
          </p>
          <p>
            <span className="text-text-primary">{t('Email delivery:')}</span>{' '}
            {t('an SMTP provider processes the address and message needed to send verification and reset codes.')}
          </p>
        </Section>

        <Section title={t('5. Retention and deletion')}>
          <p>
            {t('Account data and content are kept until you delete your account. Account deletion is available in Settings after email verification; it removes your user row and, through database cascades, your posts, comments, likes, messages, interviews, notifications and friend requests, and deletes your uploaded avatar file. Messages already delivered to another participant may remain visible to them.')}
          </p>
        </Section>

        <Section title={t('6. Your choices and rights')}>
          <p>
            {t('You can view and update your profile, change your password, manage two-factor authentication, and delete your account in Settings. For any other request concerning your data, contact the project team through the repository or during the 42 evaluation.')}
          </p>
        </Section>

        <Section title={t('7. Security')}>
          <p>
            {t('Passwords are hashed with bcrypt, sessions use signed tokens, and the application is served over HTTPS with rate limits on authentication endpoints. No system is perfectly secure; use a unique password and do not share your account.')}
          </p>
        </Section>

        <Section title={t('8. Children')}>
          <p>
            {t('The service is intended for students and adults and is not directed at children under 13. Do not create an account if you are under the age required by your local law.')}
          </p>
        </Section>

        <Section title={t('9. Changes to this policy')}>
          <p>
            {t('This policy may change as the project evolves. The date at the top of this page shows the latest revision, and continued use after a change means you accept the updated policy.')}
          </p>
        </Section>

        <Section title={t('10. Contact')}>
          <p>
            {t('This is a non-commercial educational project. Questions about privacy can be raised with the team through the project repository.')}
          </p>
        </Section>
      </main>
      <Footer />
    </div>
  )
}
