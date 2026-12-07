import type { ChangeEvent } from 'react'
import { useI18n } from '../../i18n'
import PasswordInput from '../ui/PasswordInput'

type Props = {
  id: string
  label: string
  type: string
  value: string
  onChange: (e: ChangeEvent<HTMLInputElement>) => void
  placeholder?: string
  autoComplete?: string
  visible?: boolean
  onToggleVisibility?: () => void
}

const inputClass =
  'w-full bg-[#1e212b] border border-[#2d313f] rounded-lg px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none transition-all duration-150'

export default function AuthInput({
  id,
  label,
  type,
  value,
  onChange,
  placeholder,
  autoComplete,
  visible,
  onToggleVisibility,
}: Props) {
  const { t } = useI18n()

  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-gray-300 mb-2">
        {t(label)}
      </label>
      {type === 'password' ? (
        <PasswordInput
          id={id}
          name={id}
          autoComplete={autoComplete}
          placeholder={placeholder && t(placeholder)}
          value={value}
          onChange={onChange}
          visible={visible}
          onToggleVisibility={onToggleVisibility}
          className={inputClass}
        />
      ) : (
        <input
          id={id}
          name={id}
          type={type}
          autoComplete={autoComplete}
          placeholder={placeholder && t(placeholder)}
          value={value}
          onChange={onChange}
          className={inputClass}
        />
      )}
    </div>
  )
}