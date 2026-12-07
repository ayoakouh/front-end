import SectionHeader from "../components/ui/SectionHeader";
import { navigate } from "../router";


export default function NotFoundPage() {
    return (
        <section className="mx-auto max-w-3xl py-8">
            <SectionHeader title="Page Not Found" />
                <div className="mt-6 text-center">
                    <p className="text-lg text-[#9E9EA7]">
                        Could Not Find This Page.
                    </p>

                    <button
                        className="inline-flex items-center justify-center gap-2 rounded-lg font-medium px-4 py-2 bg-transparent border border-[#2A2B35] hover:bg-[#1A1B22] transition-colors text-sm text-[#F4F4F7]"
                        onClick={() => navigate('/')}
                    >
                        Go Home
                    </button>
                </div>
        </section>
    )
}