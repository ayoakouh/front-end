import { useI18n } from '../../i18n'

const testimonials = [
  { initials: 'MC', name: 'Maya Chen',     tag: 'Machine Learning',      quote: 'Finally, a place where the depth of your work matters more than the reach of your posts.' },
  { initials: 'EM', name: 'Elias Morgan',  tag: 'Systems Engineering',   quote: 'The best conversations I’ve had online started with people who actually know their craft.' },
  { initials: 'AO', name: 'Amara Okafor',  tag: 'Behavioral Science',    quote: 'I came to share what I know. I stayed for everything I didn’t.' },
]

export default function TestimonialsSection() {
  const { t } = useI18n()

  return (
    <section className="py-16 pb-20 sm:py-20 sm:pb-28 px-4 sm:px-6" id="community">
      <div className="max-w-6xl mx-auto">
        <h2 className="font-serif tracking-[-0.02em] text-3xl sm:text-4xl text-center text-text-primary font-normal mb-10 sm:mb-14">
          {t('In good, thoughtful company.')}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {testimonials.map((item) => (
            <div key={item.name} className="bg-bg-surface border border-border-subtle rounded-[0.875rem] p-6 sm:p-8 flex flex-col justify-between shadow-xs">
              <blockquote className="font-serif tracking-[-0.02em] text-lg sm:text-[19px] leading-relaxed text-text-light mb-9 font-normal">
                “{t(item.quote)}”
              </blockquote>
              <div className="flex items-center gap-x-3.5 pt-2">
                <div className="w-10 h-10 rounded-full bg-bg-elevated border border-border-subtle flex items-center justify-center text-xs font-semibold text-text-secondary shrink-0">
                  {item.initials}
                </div>
                <div className="text-start">
                  <div className="text-sm font-medium text-text-primary leading-tight">{item.name}</div>
                  <div className="text-xs text-amber-600 font-normal mt-0.5">{t('Verified')} · {t(item.tag)}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}