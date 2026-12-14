import { Link } from 'react-router-dom'
import Avatar from '../Avatar'
import type { AuthUser } from '../../api/api'
import { expertiseLabel } from '../../api/functions'
import { useI18n } from '../../i18n'
// import { useEffect, useState } from "react"
// import { useAuth } from "../../api/api"



type Props = {
  user: AuthUser
  postCount: number
}

export default function ProfileInfoCard({ user, postCount }: Props) {
  const { t } = useI18n()
  const handle = `@${user.username.toLowerCase().replace(/\s+/g, '')}`

  return (
    <section className="bg-bg-surface border border-border-subtle rounded-xl p-5 sm:p-7 shadow-xl">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4 sm:gap-5 min-w-0">
          <Avatar name={user.username} src={user.avatar_url} size="w-14 h-14 sm:w-[72px] sm:h-[72px] shrink-0" />
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-serif text-text-primary tracking-tight"><bdi>{user.username}</bdi></h2>
              <span className="inline-flex items-center justify-center text-amber-500" title={t('Verified Member')}>
                <svg className="w-[19px] h-[19px]" fill="none" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" fill="#D99B26" r="9"></circle>
                  <path d="M8.5 12.2l2.3 2.3 4.7-4.8" stroke="#13141B" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2"></path>
                </svg>
              </span>
            </div>
            {user.expertise && (
              <p className="text-[14px] text-text-light font-normal">{t(expertiseLabel(user.expertise))}</p>
            )}
            <p className="text-[12px] text-text-muted font-normal"><bdi>{handle}</bdi> · {t('Joined October 2026')}</p>
          </div>
        </div>
        <div>
          <Link to="/settings" className="inline-flex items-center gap-2 px-3.5 py-1.5 text-[13px] font-medium text-text-primary bg-bg-surface hover:bg-bg-elevated border border-border-subtle rounded-md transition-colors">
            <svg className="w-3.5 h-3.5 text-text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
            </svg>
            {t('Edit profile')}
          </Link>
        </div>
      </div>

      <p className="mt-6 text-[13.5px] leading-relaxed text-text-secondary max-w-3xl">
        {t('Building thoughtful software. Interested in reliable systems, clear abstractions, and the decisions behind good engineering.')}
      </p>

      <div className="my-5 border-t border-border-subtle"></div>

      <div className="flex flex-wrap items-center gap-x-8 gap-y-2 text-[13px]">
        <div><span className="font-bold text-text-primary">{postCount}</span><span className="text-text-secondary font-medium ms-1">{t('posts')}</span></div>
        <div><span className="font-bold text-text-primary">0</span><span className="text-text-secondary font-medium ms-1">{t('connections')}</span></div>
        <div><span className="font-bold text-text-primary">0</span><span className="text-text-secondary font-medium ms-1">{t('followers')}</span></div>
      </div>
    </section>
  )
}