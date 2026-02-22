import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import { useCart } from '@/context/CartContext'

export function Cart() {
  const { t } = useTranslation()
  const { items, removeFromCart, updateQuantity, totalPrice } = useCart()

  return (
    <main className="min-h-screen pt-20 pb-16 sm:pt-24">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 text-2xl font-bold text-white sm:mb-8 sm:text-4xl"
        >
          {t('cart.title')}
        </motion.h1>

        {items.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="rounded-2xl border border-dark-600/50 bg-dark-800/50 p-12 text-center"
          >
            <p className="text-dark-400">{t('cart.empty')}</p>
            <Link
              to="/catalog"
              className="mt-6 inline-block rounded-full bg-brand-500 px-6 py-3 font-medium text-white hover:bg-brand-400"
            >
              {t('hero.cta')}
            </Link>
          </motion.div>
        ) : (
          <>
            <div className="space-y-4">
              <AnimatePresence>
                {items.map((item) => (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="flex flex-col gap-4 rounded-2xl border border-dark-600/50 bg-dark-800/50 p-4 sm:flex-row sm:gap-4"
                  >
                    <div className="flex gap-4 sm:flex-1">
                    <img
                      src={item.image || '/placeholder.svg'}
                      alt={item.name}
                      className="h-20 w-20 shrink-0 rounded-xl object-cover sm:h-24 sm:w-24"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          'https://placehold.co/96x96/1a1a1d/22c55e?text=No'
                      }}
                    />
                    <div className="flex flex-1 flex-col justify-between gap-2">
                      <div>
                        <h3 className="font-medium text-white line-clamp-2">{item.name}</h3>
                        <p className="text-sm text-dark-400">
                          €{item.price.toFixed(2)} × {item.quantity}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() =>
                            updateQuantity(item.id, item.quantity - 1)
                          }
                          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-dark-600 text-lg text-white hover:bg-dark-500 active:scale-95"
                        >
                          −
                        </button>
                        <span className="min-w-[2rem] text-center text-white">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() =>
                            updateQuantity(item.id, item.quantity + 1)
                          }
                          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-dark-600 text-lg text-white hover:bg-dark-500 active:scale-95"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    </div>
                    <div className="flex items-center justify-between border-t border-dark-600/50 pt-3 sm:flex-col sm:items-end sm:justify-between sm:border-0 sm:pt-0">
                      <button
                        onClick={() => removeFromCart(item.id)}
                        className="min-h-[44px] min-w-[44px] rounded-lg text-sm text-red-400 hover:bg-red-500/10 hover:text-red-300 sm:min-h-0 sm:min-w-0"
                      >
                        {t('cart.remove')}
                      </button>
                      <span className="font-semibold text-brand-400 sm:block">
                        €{(item.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            <motion.div
              layout
              className="mt-8 flex items-center justify-between rounded-2xl border border-dark-600/50 bg-dark-800/50 p-6"
            >
              <span className="text-lg font-medium text-white">
                {t('cart.total')}
              </span>
              <span className="text-2xl font-bold text-brand-400">
                €{totalPrice.toFixed(2)}
              </span>
            </motion.div>

            <div className="mt-6 text-center sm:text-right">
              <Link
                to="/checkout"
                className="inline-flex min-h-[48px] min-w-[44px] items-center justify-center rounded-full bg-brand-500 px-8 py-4 font-semibold text-white transition-colors hover:bg-brand-400 active:scale-[0.98]"
              >
                {t('cart.checkout')}
              </Link>
            </div>
          </>
        )}
      </div>
    </main>
  )
}
