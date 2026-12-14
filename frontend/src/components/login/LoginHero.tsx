import { useI18n } from '../../i18n'

export default function LoginHero() {
  const { t } = useI18n()

  return (
    <section className="lg:col-span-7 flex flex-col justify-center pe-0 lg:pe-12">
      <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-text-secondary mb-6">
        {t('YOUR COMMUNITY IS WAITING')}
      </p>
      <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl lg:text-[68px] leading-[1.08] font-normal text-text-primary mb-6 sm:mb-8 tracking-[-0.015em]">
        {t('Good conversations')}<br />{t("don't end here.")}
      </h1>
      <p className="text-text-secondary text-[15px] sm:text-base leading-relaxed max-w-lg mb-10">
        {t('Pick up where you left off. Fresh perspectives, familiar minds, and ideas worth your time.')}
      </p>
    </section>
  )
}