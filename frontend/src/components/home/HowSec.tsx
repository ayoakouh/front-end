import { useI18n } from '../../i18n'

const steps = [
  { n: '01', title: 'Sign Up',              body: 'Create your profile. Tell us what you know and where your curiosity takes you.' },
  { n: '02', title: 'Pass the AI Interview', body: 'A thoughtful conversation, not a checklist. Show the depth of your expertise.' },
  { n: '03', title: 'Start Posting',         body: 'Earn your verified badge and contribute to a community that values substance.' },
]

export default function HowItWorksSection() {
  const { t } = useI18n()

  return (
    <section className="py-16 sm:py-20 px-4 sm:px-6" id="how-it-works">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between mb-10 sm:mb-12 gap-4">
          <h2 className="font-serif tracking-[-0.02em] text-3xl sm:text-4xl text-text-primary font-normal">
            {t('Your expertise belongs here.')}
          </h2>
          <span className="tracking-[0.16em] text-[0.6875rem] text-text-muted font-medium uppercase">
            {t('THREE STEPS. A HIGHER STANDARD.')}
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {steps.map((s) => (
            <div key={s.n} className="bg-bg-surface border border-border-subtle rounded-[0.875rem] p-6 sm:p-8 flex flex-col justify-start shadow-xs">
              <span className="font-serif tracking-[-0.02em] text-brand text-3xl sm:text-4xl font-normal mb-5 block">{s.n}</span>
              <h3 className="text-text-primary font-semibold text-lg mb-3">{t(s.title)}</h3>
              <p className="text-text-secondary text-sm leading-relaxed">{t(s.body)}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}