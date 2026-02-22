import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import { useCart } from '@/context/CartContext'
import { LanguageSwitcher } from './LanguageSwitcher'

export function Navbar() {
  const { t } = useTranslation()
  const { totalItems } = useCart()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  const navLinks = [
    { to: '/', label: t('nav.home') },
    { to: '/catalog', label: t('nav.catalog') },
    { to: '/about', label: t('nav.about') },
  ]

  return (
    <motion.header
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className="fixed left-0 right-0 top-0 z-50 border-b border-dark-600/50 bg-dark-900/80 backdrop-blur-xl pt-[env(safe-area-inset-top)]"
    >
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 sm:py-4 lg:px-8">
        <Link to="/" className="text-lg font-bold text-white sm:text-xl md:text-2xl" onClick={() => setMenuOpen(false)}>
          Max<span className="text-brand-400">Profit</span>
        </Link>

        {/* Desktop: links + cart + language */}
        <div className="hidden items-center gap-4 md:flex md:gap-6">
          {navLinks.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              className="min-h-[44px] min-w-[44px] items-center justify-center text-sm font-medium text-dark-400 transition-colors hover:text-white sm:inline-flex"
            >
              {label}
            </Link>
          ))}
          <Link
            to="/cart"
            className="relative flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-full bg-dark-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-dark-600"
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

        {/* Mobile: cart + hamburger */}
        <div className="flex items-center gap-2 md:hidden">
          <Link
            to="/cart"
            className="relative flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-dark-700 px-3 py-2 text-sm font-medium text-white"
          >
            {t('nav.cart')}
            {totalItems > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-brand-500 text-xs font-bold">
                {totalItems}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-white hover:bg-dark-600"
            aria-label={menuOpen ? t('nav.closeMenu') || 'Close menu' : t('nav.openMenu') || 'Open menu'}
          >
            {menuOpen ? (
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </nav>

      {/* Mobile menu overlay: непрозрачный фон, клик вне меню закрывает */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, pointerEvents: 'none' }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-dark-900 md:hidden"
            style={{ top: 'calc(57px + env(safe-area-inset-top, 0px))' }}
            onClick={() => setMenuOpen(false)}
            role="presentation"
          >
            <div
              className="flex flex-col gap-1 px-4 py-6"
              onClick={(e) => e.stopPropagation()}
            >
              {navLinks.map(({ to, label }) => (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setMenuOpen(false)}
                  className="min-h-[48px] rounded-xl px-4 py-3 text-base font-medium text-white transition-colors hover:bg-dark-700 active:bg-dark-600"
                >
                  {label}
                </Link>
              ))}
              <div className="mt-4 border-t border-dark-600 pt-4">
                <LanguageSwitcher />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  )
}
