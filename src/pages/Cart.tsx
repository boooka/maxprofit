import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import { useCart } from '@/context/CartContext'

export function Cart() {
  const { t } = useTranslation()
  const { items, removeFromCart, updateQuantity, totalPrice } = useCart()

  return (
    <main className="min-h-screen pt-24 pb-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 text-4xl font-bold text-white"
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
                    className="flex gap-4 rounded-2xl border border-dark-600/50 bg-dark-800/50 p-4"
                  >
                    <img
                      src={item.image || '/placeholder.svg'}
                      alt={item.name}
                      className="h-24 w-24 rounded-xl object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          'https://placehold.co/96x96/1a1a1d/22c55e?text=No'
                      }}
                    />
                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        <h3 className="font-medium text-white">{item.name}</h3>
                        <p className="text-sm text-dark-400">
                          €{item.price.toFixed(2)} × {item.quantity}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() =>
                            updateQuantity(item.id, item.quantity - 1)
                          }
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-dark-600 text-white hover:bg-dark-500"
                        >
                          −
                        </button>
                        <span className="w-8 text-center text-white">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() =>
                            updateQuantity(item.id, item.quantity + 1)
                          }
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-dark-600 text-white hover:bg-dark-500"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-col items-end justify-between">
                      <span className="font-semibold text-brand-400">
                        €{(item.price * item.quantity).toFixed(2)}
                      </span>
                      <button
                        onClick={() => removeFromCart(item.id)}
                        className="text-sm text-red-400 hover:text-red-300"
                      >
                        {t('cart.remove')}
                      </button>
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

            <div className="mt-6 text-right">
              <Link
                to="/checkout"
                className="inline-block rounded-full bg-brand-500 px-8 py-4 font-semibold text-white transition-colors hover:bg-brand-400"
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
