import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { useCart } from '@/context/CartContext'
import { LanguageSwitcher } from './LanguageSwitcher'

export function Navbar() {
  const { t } = useTranslation()
  const { totalItems } = useCart()

  return (
    <motion.header
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className="fixed left-0 right-0 top-0 z-50 border-b border-dark-600/50 bg-dark-900/80 backdrop-blur-xl"
    >
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <Link to="/" className="text-xl font-bold text-white sm:text-2xl">
          Max<span className="text-brand-400">Profit</span>
        </Link>

        <div className="flex items-center gap-4 sm:gap-6">
          <Link
            to="/"
            className="hidden text-sm font-medium text-dark-400 transition-colors hover:text-white sm:block"
          >
            {t('nav.home')}
          </Link>
          <Link
            to="/catalog"
            className="text-sm font-medium text-dark-400 transition-colors hover:text-white"
          >
            {t('nav.catalog')}
          </Link>
          <Link
            to="/about"
            className="hidden text-sm font-medium text-dark-400 transition-colors hover:text-white sm:block"
          >
            {t('nav.about')}
          </Link>
          <Link
            to="/cart"
            className="relative flex items-center gap-2 rounded-full bg-dark-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-dark-600"
          >
            {t('nav.cart')}
            {totalItems > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand-500 text-xs font-bold"
              >
                {totalItems}
              </motion.span>
            )}
          </Link>
          <LanguageSwitcher />
        </div>
      </nav>
    </motion.header>
  )
}
