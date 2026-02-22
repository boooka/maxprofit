import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'

const LANGUAGES = [
  { code: 'ru', label: 'RU' },
  { code: 'en', label: 'EN' },
  { code: 'lt', label: 'LT' },
] as const

export function LanguageSwitcher() {
  const { i18n } = useTranslation()

  return (
    <div className="flex gap-1 rounded-full bg-dark-700/50 p-1 backdrop-blur-sm">
      {LANGUAGES.map(({ code, label }) => (
        <button
          key={code}
          onClick={() => {
            i18n.changeLanguage(code)
            localStorage.setItem('language', code)
          }}
          className={`relative rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
            i18n.language === code
              ? 'text-white'
              : 'text-dark-500 hover:text-white'
          }`}
        >
          {i18n.language === code && (
            <motion.span
              layoutId="lang-bg"
              className="absolute inset-0 rounded-full bg-brand-500/30"
              transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
            />
          )}
          <span className="relative z-10">{label}</span>
        </button>
      ))}
    </div>
  )
}
