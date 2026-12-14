import { useI18n } from '../../i18n'

export default function RegisterHero()
{
  const { t } = useI18n()

  return (
    <section className="lg:col-span-7 flex flex-col justify-center pe-0 lg:pe-12">
      <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-text-secondary mb-6">
        {t('01 / YOUR NEXT CHAPTER')}
      </p>
      <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl lg:text-[68px] leading-[1.08] font-normal text-text-primary mb-6 sm:mb-8 tracking-[-0.015em]">
        {t('Great minds')}<br />{t('deserve good')}<br />{t('company.')}
      </h1>
      <p className="text-text-secondary text-[15px] sm:text-base leading-relaxed max-w-lg mb-10">
        {t('Bring your experience. Find your peers. Join a network where what you know matters more than who you know.')}
      </p>

      <div className="flex flex-col space-y-4 text-[14.5px]">
        <div className="flex items-center gap-x-3 text-text-primary font-medium">
          <span className="text-text-primary font-mono text-sm tracking-wider">01</span>
          <span>{t('Create your account')}</span>
        </div>
        <div className="flex items-center gap-x-3 text-[#585c6c]">
          <span className="font-mono text-sm tracking-wider">02</span>
          <span>{t('Show your expertise in an AI interview')}</span>
        </div>
        <div className="flex items-center gap-x-3 text-[#585c6c]">
          <span className="font-mono text-sm tracking-wider">03</span>
          <span>{t('Get verified. Start contributing.')}</span>
        </div>
      </div>
    </section>
  )
}