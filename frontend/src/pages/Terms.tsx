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

export default function Terms() {
  const { t } = useI18n()

  return (
    <div className="min-h-screen bg-bg-base text-text-primary antialiased selection:bg-brand selection:text-white">
      <Header />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-semibold tracking-tight text-text-primary">{t('Terms of Service')}</h1>
        <p className="mt-2 text-sm text-text-muted">{t('Last updated: 8 December 2026')}</p>

        <p className="mt-6 text-sm leading-relaxed text-text-secondary">
          {t('These terms govern your use of Verity, a knowledge-sharing social network created as a student project for the 42 curriculum.')}
        </p>

        <Section title={t('1. Acceptance')}>
          <p>
            {t('By creating an account, signing in with Google, or using the service, you agree to these Terms of Service and our Privacy Policy. If you do not agree, do not use the service.')}
          </p>
        </Section>

        <Section title={t('2. The service')}>
          <p>
            {t('Verity lets users publish posts, comment, like, connect with other users, chat in real time, search content, and take an AI-assisted verification interview. It is an educational project provided free of charge, without a service-level guarantee. Features may change, break or be withdrawn, and data may be reset during development. The project is not affiliated with or endorsed by Google or Cloudflare.')}
          </p>
        </Section>

        <Section title={t('3. Your account')}>
          <p>
            {t('Provide accurate registration details and keep your credentials confidential. You are responsible for activity under your account. One person should not maintain multiple accounts to evade restrictions, and you must not impersonate another person.')}
          </p>
        </Section>

        <Section title={t('4. Acceptable use')}>
          <p>{t('You agree not to:')}</p>
          <ul className="list-disc space-y-1 ps-5">
            <li>{t('post content that is unlawful, threatening, harassing, hateful or sexually exploitative;')}</li>
            <li>{t('spam, scrape, or automate requests in a way that degrades the service for others;')}</li>
            <li>{t('upload malware or attempt to break authentication, authorization or rate limits;')}</li>
            <li>{t('attempt to manipulate or bypass the verification interview, including by instructing the AI evaluator;')}</li>
            <li>{t("infringe intellectual property or share another person's private information without consent.")}</li>
          </ul>
        </Section>

        <Section title={t('5. Your content')}>
          <p>
            {t('You keep ownership of the content you publish. You grant the project a non-exclusive licence to store, process and display that content for the purpose of operating the service. You are responsible for having the right to share what you post. We may remove content or restrict accounts that violate these terms or applicable law.')}
          </p>
        </Section>

        <Section title={t('6. Verification interview and badge')}>
          <p>
            {t('The interview is graded by an AI model and can produce incorrect results. Passing grants a "verified" badge that signals completion of the interview; it is not a professional certification or a guarantee of expertise. The badge can be removed if the interview result is found to have been obtained improperly, for example by scripting, bypassing or manipulating the interview, or by breaking the rules in section 4. Removal returns the account to read-only mode until a new interview is passed, and repeated abuse may also lead to suspension under section 8. Interview cooldowns and retake limits apply.')}
          </p>
        </Section>

        <Section title={t('7. Third-party services')}>
          <p>
            {t('Google sign-in and the AI interview rely on third-party services governed by their own terms. We are not responsible for their availability or actions.')}
          </p>
        </Section>

        <Section title={t('8. Termination')}>
          <p>
            {t('You may delete your account at any time in Settings. We may suspend or terminate access for violations of these terms or to protect the service and its users.')}
          </p>
        </Section>

        <Section title={t('9. Disclaimers')}>
          <p>
            {t('The service is provided "as is" and "as available", without warranties of any kind, express or implied, including fitness for a particular purpose and non-infringement.')}
          </p>
        </Section>

        <Section title={t('10. Limitation of liability')}>
          <p>
            {t('To the maximum extent permitted by law, the project contributors are not liable for indirect, incidental or consequential damages, or for loss of data or content, arising from your use of the service. Nothing in these terms excludes liability that cannot be excluded by law.')}
          </p>
        </Section>

        <Section title={t('11. Changes')}>
          <p>
            {t('These terms may be updated as the project evolves. The date at the top of this page shows the latest revision. Continued use after a change means you accept the updated terms.')}
          </p>
        </Section>

        <Section title={t('12. Contact')}>
          <p>
            {t('Questions about these terms can be raised with the team through the project repository or during the 42 evaluation.')}
          </p>
        </Section>
      </main>
      <Footer />
    </div>
  )
}
