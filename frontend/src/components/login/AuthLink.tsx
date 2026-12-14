import { Link } from 'react-router-dom'
import { useI18n } from '../../i18n'

type Props = {
  mode: 'login' | 'register'
}

export default function AuthLinks({ mode }: Props) {
  const { t } = useI18n()
  const linkClass = "text-text-primary hover:text-text-primary font-medium underline underline-offset-4 decoration-border-strong hover:decoration-text-primary transition-colors"

  return (
    <div className="pt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-center">
      {mode === 'login' ? (
        <>
          <div>
            <span className="text-text-secondary">{t('New here?')}{' '}</span>
            <Link to="/register" className={linkClass}>
              {t('Create an account')}
            </Link>
          </div>
          <div>
            <span className="text-text-secondary">{t('Reset Password?')}{' '}</span>
            <Link to="/reset_pass" className={linkClass}>
              {t('Reset')}
            </Link>
          </div>
        </>
      ) : (
        <div>
          <span className="text-text-secondary">{t('Already have an account?')}{' '}</span>
          <Link to="/login" className={linkClass}>
            {t('Log in')}
          </Link>
        </div>
      )}
    </div>
  )
}