import SectionHeader from "../components/ui/SectionHeader";
import { useNavigate } from 'react-router-dom'
import { useI18n } from '../i18n'

export default function PendingPage() {
    const navigate = useNavigate()
    const { t } = useI18n()


    return (
        <section className="mx-auto max-w-3xl py-8">
            <SectionHeader
                title={t("Interview Submitted")}
            />
            <div className="mt-8 space-y-4 text-text-light">
                <p className="text-lg">
                    {t("Thank you for completing the interview. We'll review your answers and get back to you within 3-5 business days.")}
                </p>
                <button
                    className="w-full py-3 bg-brand text-white rounded-lg font-medium text-sm hover:bg-brand-hover transition-colors"
                    onClick={() => navigate('/')}
                    >
                    {t("Go back to homepage")}
                </button>
            </div>
        </section>
    )
}