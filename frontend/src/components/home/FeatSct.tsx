import { useI18n } from '../../i18n'

const features = [
  {
    title: 'Verified Expertise',
    body: 'Your knowledge speaks first. An AI-powered interview verifies the experience behind every voice.',
    path: 'M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z',
  },
  {
    title: 'Real Connections',
    body: 'Find people who understand your field—and challenge you to see beyond it.',
    path: 'M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z',
  },
  {
    title: 'Deep Conversations',
    body: 'Go past the headline. Share ideas worth reading and have discussions worth staying for.',
    path: 'M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z',
  },
]

export default function FeaturesSection() {
  const { t } = useI18n()

  return (
    <section className="py-16 sm:py-20 px-4 sm:px-6" id="difference">
      <div className="max-w-6xl mx-auto">
        <h2 className="font-serif tracking-[-0.02em] text-3xl sm:text-4xl text-center text-text-primary font-normal mb-10 sm:mb-14">
          {t('Less noise. More knowledge.')}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f) => (
            <div key={f.title} className="bg-bg-surface border border-border-subtle rounded-[0.875rem] p-6 sm:p-8 flex flex-col justify-start shadow-xs">
              <div className="text-brand mb-6">
                <svg aria-hidden="true" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                  <path d={f.path} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <h3 className="text-text-primary font-semibold text-lg mb-3">{t(f.title)}</h3>
              <p className="text-text-secondary text-sm leading-relaxed">{t(f.body)}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}