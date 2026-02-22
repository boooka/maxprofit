import { useEffect, useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { stripeApi } from '@/api'
import { useCart } from '@/context/CartContext'

export function CheckoutSuccess() {
  const { t } = useTranslation()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { clearCart } = useCart()
  const sessionId = searchParams.get('session_id')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!sessionId) {
      setError(t('checkout.invalidSession'))
      setLoading(false)
      return
    }
    stripeApi
      .verifySession(sessionId)
      .then(() => {
        clearCart()
        setLoading(false)
      })
      .catch((err) => {
        setError(err.message || t('checkout.verificationFailed'))
        setLoading(false)
      })
  }, [sessionId, clearCart])

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center pt-24">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="h-12 w-12 rounded-full border-2 border-brand-500 border-t-transparent"
        />
      </main>
    )
  }

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center pt-24">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="rounded-2xl border border-red-500/30 bg-dark-800/50 p-12 text-center"
        >
          <span className="text-4xl">⚠</span>
          <h2 className="mt-4 text-xl font-bold text-white">{error}</h2>
          <button
            onClick={() => navigate('/checkout')}
            className="mt-6 rounded-full bg-dark-600 px-6 py-2 text-white hover:bg-dark-500"
          >
            {t('checkout.backToCheckout')}
          </button>
        </motion.div>
      </main>
    )
  }

  return (
    <main className="flex min-h-screen items-center justify-center pt-24">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="rounded-2xl border border-brand-500/30 bg-dark-800/50 p-12 text-center"
      >
        <span className="text-6xl">✓</span>
        <h2 className="mt-4 text-2xl font-bold text-white">
          {t('checkout.success')}
        </h2>
        <p className="mt-2 text-dark-400">
          {t('checkout.successDetails')}
        </p>
        <button
          onClick={() => navigate('/catalog')}
          className="mt-8 rounded-full bg-brand-500 px-8 py-3 font-medium text-white hover:bg-brand-400"
        >
          {t('checkout.toCatalog')}
        </button>
      </motion.div>
    </main>
  )
}
