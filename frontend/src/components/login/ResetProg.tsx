export type ResetStep = 'email' | 'verify' | 'reset'

type Props = { step: ResetStep }

const STEPS: ResetStep[] = ['email', 'verify', 'reset']

export default function ResetProgress({ step }: Props) {
  const currentIndex = STEPS.indexOf(step)

  return (
    <div className="flex gap-2 mb-6">
      {STEPS.map((s, i) => {
        const active = currentIndex >= i
        return (
          <div key={s} className={`h-1.5 flex-1 rounded-full ${ active ? 'bg-[#675cfb]' : 'bg-[#292e3d]' }`} />
        )
      })}
    </div>
  )
}