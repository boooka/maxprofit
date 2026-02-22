import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'

export function Footer() {
  const { t } = useTranslation()

  return (
    <motion.footer
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true }}
      className="border-t border-dark-600/50 bg-dark-800/30 py-8"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:justify-between sm:gap-6">
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-dark-400">
            <span>{t('about.contactPerson')}: {t('about.contactName')}</span>
            <a
              href={`mailto:${t('about.contactEmail')}`}
              className="text-dark-400 transition-colors hover:text-brand-400"
            >
              {t('about.contactEmail')}
            </a>
            <a
              href={`tel:${t('about.contactPhone').replace(/\s/g, '')}`}
              className="text-dark-400 transition-colors hover:text-brand-400"
            >
              {t('about.contactPhone')}
            </a>
          </div>
          <div className="text-xs text-dark-500">
            © {new Date().getFullYear()} MaxProfit. {t('footer.rights')}
          </div>
        </div>
      </div>
    </motion.footer>
  )
}
