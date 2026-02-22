import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import { productsApi } from '@/api'
import { useCart } from '@/context/CartContext'
import type { Product } from '@/types'

type ViewMode = 'grid' | 'table'

interface CatalogProps {
  embedded?: boolean
}

const PLACEHOLDER_IMG = 'https://placehold.co/400x400/1a1a1d/22c55e?text=No+Image'

export function Catalog({ embedded = false }: CatalogProps) {
  const { t } = useTranslation()
  const { addToCart } = useCart()
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState<ViewMode>('grid')
  const effectiveView = embedded ? 'table' : viewMode

  useEffect(() => {
    productsApi
      .getAll()
      .then(setProducts)
      .catch(() => setProducts([]))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className={`flex items-center justify-center py-24 ${embedded ? '' : 'min-h-screen pt-24'}`}>
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="h-12 w-12 rounded-full border-2 border-brand-500 border-t-transparent"
        />
      </div>
    )
  }

  const Wrapper = embedded ? 'section' : 'main'
  return (
    <Wrapper className={embedded ? 'py-10 sm:py-16' : 'min-h-screen pt-20 pb-16 sm:pt-24'}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-2xl font-bold text-white sm:text-3xl md:text-4xl"
          >
            {t('catalog.title')}
          </motion.h1>
          {!embedded && (
            <div className="flex rounded-xl border border-dark-600 bg-dark-800 p-1">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`min-h-[44px] rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-brand-500 text-white'
                    : 'text-dark-400 hover:text-white'
                }`}
              >
                {t('catalog.viewGrid')}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`min-h-[44px] rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
                  viewMode === 'table'
                    ? 'bg-brand-500 text-white'
                    : 'text-dark-400 hover:text-white'
                }`}
              >
                {t('catalog.viewTable')}
              </button>
            </div>
          )}
        </div>

        {products.length === 0 ? (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center text-dark-400"
          >
            {t('catalog.noProducts')}
          </motion.p>
        ) : effectiveView === 'table' ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="overflow-hidden rounded-xl border border-dark-600/50 bg-dark-800/50"
          >
            <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
              <table className="w-full min-w-[520px] border-collapse">
                <thead>
                  <tr className="border-b border-dark-600">
                    <th className="w-20 px-4 py-3" aria-label="Image" />
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-dark-400">
                      {t('catalog.product')}
                    </th>
                    <th className="hidden px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-dark-400 sm:table-cell">
                      {t('catalog.description')}
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-dark-400">
                      {t('catalog.price')}
                    </th>
                    <th className="w-28 px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => (
                    <tr
                      key={product.id}
                      className="border-b border-dark-600/50 transition-colors hover:bg-dark-700/50 last:border-b-0"
                    >
                      <td className="px-4 py-3">
                        <div className="h-14 w-14 overflow-hidden rounded-lg bg-dark-700 sm:h-16 sm:w-16">
                          <img
                            src={product.image || '/placeholder.svg'}
                            alt={product.name}
                            className="h-full w-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = PLACEHOLDER_IMG
                            }}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-medium text-white">
                          {product.name}
                        </span>
                      </td>
                      <td className="hidden px-4 py-3 text-sm text-dark-400 sm:table-cell">
                        <span className="line-clamp-2">{product.description}</span>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-brand-400">
                        €{product.price.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => addToCart(product)}
                          className="rounded-full bg-brand-500 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-brand-400"
                        >
                          {t('catalog.addToCart')}
                        </motion.button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial="hidden"
            animate="visible"
            variants={{
              visible: {
                transition: { staggerChildren: 0.05 },
              },
            }}
            className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            <AnimatePresence>
              {products.map((product) => (
                <motion.article
                  key={product.id}
                  variants={{
                    hidden: { opacity: 0, y: 30 },
                    visible: { opacity: 1, y: 0 },
                  }}
                  className="group overflow-hidden rounded-2xl border border-dark-600/50 bg-dark-800/50 transition-all hover:border-brand-500/30"
                >
                  <div className="aspect-square overflow-hidden bg-dark-700">
                    <motion.img
                      src={product.image || '/placeholder.svg'}
                      alt={product.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = PLACEHOLDER_IMG
                      }}
                    />
                  </div>
                  <div className="p-5">
                    <h3 className="font-semibold text-white line-clamp-2">
                      {product.name}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-sm text-dark-400">
                      {product.description}
                    </p>
                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-xl font-bold text-brand-400">
                        €{product.price.toFixed(2)}
                      </span>
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => addToCart(product)}
                        className="min-h-[44px] min-w-[44px] rounded-full bg-brand-500 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-400 active:scale-95"
                      >
                        {t('catalog.addToCart')}
                      </motion.button>
                    </div>
                  </div>
                </motion.article>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </Wrapper>
  )
}
