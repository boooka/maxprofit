import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'

export function About() {
  const { t } = useTranslation()

  return (
    <main className="min-h-screen pt-20 pb-16 sm:pt-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 text-2xl font-bold text-white sm:mb-10 sm:text-4xl"
        >
          {t('about.title')}
        </motion.h1>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-2xl border border-dark-600/50 bg-dark-800/50 p-8 sm:p-10"
        >
          <div className="grid gap-8 sm:grid-cols-1 md:grid-cols-3">
            <div>
              <p className="text-sm font-medium uppercase tracking-wider text-dark-400">
                {t('about.email')}
              </p>
              <a
                href={`mailto:${t('about.contactEmail')}`}
                className="mt-2 block text-lg text-brand-400 transition-colors hover:text-brand-300"
              >
                {t('about.contactEmail')}
              </a>
            </div>
            <div>
              <p className="text-sm font-medium uppercase tracking-wider text-dark-400">
                {t('about.phone')}
              </p>
              <a
                href={`tel:${t('about.contactPhone').replace(/\s/g, '')}`}
                className="mt-2 block text-lg text-brand-400 transition-colors hover:text-brand-300"
              >
                {t('about.contactPhone')}
              </a>
            </div>
            <div>
              <p className="text-sm font-medium uppercase tracking-wider text-dark-400">
                {t('about.contactPerson')}
              </p>
              <p className="mt-2 text-lg text-white">
                {t('about.contactName')}
              </p>
            </div>
          </div>
          <div className="mt-8 flex flex-wrap gap-4 border-t border-dark-600/50 pt-8">
            <a
              href={t('about.instagramUrl')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-lg bg-dark-600/50 px-4 py-2.5 text-white transition-colors hover:bg-dark-500 hover:text-brand-400 active:scale-[0.98]"
            >
              <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path fillRule="evenodd" d="M12.315 2c2.43 0 2.784.013 3.808.06 1.064.049 1.791.218 2.427.465a4.902 4.902 0 011.772 1.153 4.902 4.902 0 011.153 1.772c.247.636.416 1.363.465 2.427.048 1.067.06 1.407.06 4.123v.08c0 2.643-.012 2.987-.06 4.043-.049 1.064-.218 1.791-.465 2.427a4.902 4.902 0 01-1.153 1.772 4.902 4.902 0 01-1.772 1.153c-.636.247-1.363.416-2.427.465-1.067.048-1.407.06-4.123.06h-.08c-2.643 0-2.987-.012-4.043-.06-1.064-.049-1.791-.218-2.427-.465a4.902 4.902 0 01-1.772-1.153 4.902 4.902 0 01-1.153-1.772c-.247-.636-.416-1.363-.465-2.427-.047-1.024-.06-1.379-.06-3.808v-.63c0-2.43.013-2.784.06-3.808.049-1.064.218-1.791.465-2.427a4.902 4.902 0 011.153-1.772A4.902 4.902 0 015.45 2.525c.636-.247 1.363-.416 2.427-.465C8.901 2.013 9.256 2 11.685 2h.63zm0 5.25a5.25 5.25 0 100 10.5 5.25 5.25 0 000-10.5zM12 7.875a4.125 4.125 0 100 8.25 4.125 4.125 0 000-8.25z" clipRule="evenodd" />
              </svg>
              {t('about.instagram')}
            </a>
            <a
              href={t('about.telegramUrl')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-lg bg-dark-600/50 px-4 py-2.5 text-white transition-colors hover:bg-dark-500 hover:text-brand-400 active:scale-[0.98]"
            >
              <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
              </svg>
              {t('about.telegram')}
            </a>
          </div>
        </motion.div>
      </div>
    </main>
  )
}
