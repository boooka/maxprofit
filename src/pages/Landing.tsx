import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { ScrollReveal } from '@/components/ScrollReveal'
import { Catalog } from '@/pages/Catalog'

export function Landing() {
  const { t } = useTranslation()

  return (
    <main className="min-h-screen">
      {/* Hero Section */}
      <section className="relative flex min-h-[85vh] flex-col items-center justify-center overflow-hidden px-4 pt-20 pb-[env(safe-area-inset-bottom)] sm:min-h-[90vh] sm:pt-24">
        <div className="absolute inset-0 bg-gradient-to-br from-dark-900 via-dark-800 to-dark-900" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(34,197,94,0.15),transparent)]" />
        <div className="absolute left-1/2 top-1/3 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-500/10 blur-3xl" />

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 text-center"
        >
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="mb-4 text-brand-400"
          >
            {t('hero.title')}
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.6 }}
            className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl md:text-6xl lg:text-7xl xl:text-8xl"
          >
            Max<span className="text-brand-400">Profit</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="mx-auto mt-6 max-w-2xl text-lg text-dark-400 sm:text-xl"
          >
            {t('hero.subtitle')}
          </motion.p>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
            className="mt-4 text-sm text-dark-500"
          >
            {t('hero.features')}
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9 }}
          >
            <Link
              to="/catalog"
              className="mt-10 inline-flex min-h-[48px] min-w-[48px] items-center justify-center gap-2 rounded-full bg-brand-500 px-6 py-4 font-semibold text-white shadow-lg shadow-brand-500/25 transition-all hover:bg-brand-400 hover:shadow-brand-500/40 active:scale-[0.98] sm:px-8"
            >
              {t('hero.cta')}
              <svg
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 8l4 4m0 0l-4 4m4-4H3"
                />
              </svg>
            </Link>
          </motion.div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 }}
          className="absolute bottom-10 left-1/2 -translate-x-1/2"
        >
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            className="flex flex-col items-center gap-2 text-dark-500"
          >
            <span className="text-xs">{t('hero.scroll')}</span>
            <svg
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 14l-7 7m0 0l-7-7m7 7V3"
              />
            </svg>
          </motion.div>
        </motion.div>
      </section>

      {/* Payment methods (same as checkout) */}
      <section className="border-t border-dark-600/50 bg-dark-800/50 py-12 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 sm:gap-12 sm:grid-cols-2">
            <ScrollReveal delay={0}>
              <div className="rounded-2xl border border-dark-600/50 bg-dark-700/30 p-8 backdrop-blur-sm transition-colors hover:border-brand-500/30">
                <span className="text-4xl">💳</span>
                <h3 className="mt-4 text-xl font-semibold text-white">
                  {t('checkout.card')}
                </h3>
                <p className="mt-2 text-dark-400">{t('hero.paymentCardDesc')}</p>
              </div>
            </ScrollReveal>
            <ScrollReveal delay={0.1}>
              <div className="rounded-2xl border border-dark-600/50 bg-dark-700/30 p-8 backdrop-blur-sm transition-colors hover:border-brand-500/30">
                <span className="text-4xl">₮</span>
                <h3 className="mt-4 text-xl font-semibold text-white">
                  {t('checkout.usdt')}
                </h3>
                <p className="mt-2 text-dark-400">{t('hero.paymentUsdtDesc')}</p>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Catalog */}
      <Catalog embedded />
    </main>
  )
}
