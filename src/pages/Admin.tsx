import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import { productsApi, ordersApi, authApi, uploadApi } from '@/api'
import type { Product, Order } from '@/types'

export function Admin() {
  const { t } = useTranslation()
  const [auth, setAuth] = useState(false)
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [products, setProducts] = useState<Product[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [tab, setTab] = useState<'products' | 'orders'>('products')
  const [editing, setEditing] = useState<Product | null>(null)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [form, setForm] = useState({
    name: '',
    description: '',
    price: 0,
    image: '',
  })

  useEffect(() => {
    const token = localStorage.getItem('admin_token')
    if (token) {
      setAuth(true)
      loadData()
    }
  }, [auth])

  const loadData = () => {
    productsApi.getAll().then(setProducts).catch(() => setProducts([]))
    ordersApi.getAll().then(setOrders).catch(() => setOrders([]))
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    try {
      const { token } = await authApi.login(password)
      localStorage.setItem('admin_token', token)
      setAuth(true)
      loadData()
    } catch {
      setError(t('admin.wrongPassword'))
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('admin_token')
    setAuth(false)
  }

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setUploading(true)
      let imageUrl = form.image
      if (imageFile) {
        const { url } = await uploadApi.uploadImage(imageFile)
        imageUrl = url
      }
      const productData = { ...form, image: imageUrl }
      if (editing) {
        await productsApi.update(editing.id, productData)
      } else {
        await productsApi.create(productData)
      }
      setEditing(null)
      setImageFile(null)
      setForm({ name: '', description: '', price: 0, image: '' })
      loadData()
    } catch {
      alert(t('admin.saveError'))
    } finally {
      setUploading(false)
    }
  }

  const handleDeleteProduct = async (id: string) => {
    if (!confirm(t('admin.deleteConfirm'))) return
    try {
      await productsApi.delete(id)
      loadData()
    } catch {
      alert(t('admin.deleteError'))
    }
  }

  const startEdit = (p: Product) => {
    setEditing(p)
    setForm({
      name: p.name,
      description: p.description,
      price: p.price,
      image: p.image,
    })
  }

  if (!auth) {
    return (
      <main className="flex min-h-screen items-center justify-center pt-24">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md rounded-2xl border border-dark-600/50 bg-dark-800/50 p-8"
        >
          <h1 className="text-2xl font-bold text-white">{t('admin.title')}</h1>
          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm text-dark-400">
                {t('admin.password')}
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-2 w-full rounded-xl border border-dark-600 bg-dark-800 px-4 py-3 text-white focus:border-brand-500 focus:outline-none"
              />
            </div>
            {error && <p className="text-sm text-red-400">{error}</p>}
            <button
              type="submit"
              className="w-full rounded-full bg-brand-500 py-3 font-medium text-white hover:bg-brand-400"
            >
              {t('admin.login')}
            </button>
          </form>
        </motion.div>
      </main>
    )
  }

  return (
    <main className="min-h-screen pt-24 pb-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-center justify-between">
          <h1 className="text-4xl font-bold text-white">{t('admin.title')}</h1>
          <button
            onClick={handleLogout}
            className="rounded-full border border-dark-600 px-4 py-2 text-sm text-dark-400 hover:text-white"
          >
            {t('admin.logout')}
          </button>
        </div>

        <div className="mb-6 flex gap-2">
          {(['products', 'orders'] as const).map((tabs) => (
            <button
              key={tabs}
              onClick={() => setTab(tabs)}
              className={`rounded-full px-6 py-2 font-medium transition-colors ${
                tab === tabs
                  ? 'bg-brand-500 text-white'
                  : 'bg-dark-700 text-dark-400 hover:text-white'
              }`}
            >
              {t(`admin.${tabs}`)}
            </button>
          ))}
        </div>

        {tab === 'products' && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mb-6 rounded-2xl border border-dark-600/50 bg-dark-800/50 p-6"
            >
              <h2 className="mb-4 text-lg font-semibold text-white">
                {editing ? t('admin.editProduct') : t('admin.addProduct')}
              </h2>
              <form onSubmit={handleSaveProduct} className="space-y-4">
                <div>
                  <label className="block text-sm text-dark-400">
                    {t('admin.name')}
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, name: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-dark-600 bg-dark-800 px-4 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm text-dark-400">
                    {t('admin.description')}
                  </label>
                  <textarea
                    value={form.description}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, description: e.target.value }))
                    }
                    rows={2}
                    className="mt-1 w-full rounded-xl border border-dark-600 bg-dark-800 px-4 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm text-dark-400">
                    {t('admin.price')}
                  </label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.price || ''}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        price: parseFloat(e.target.value) || 0,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-dark-600 bg-dark-800 px-4 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm text-dark-400">
                    {t('admin.image')}
                  </label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null
                      setImageFile(file)
                    }}
                    className="mt-1 w-full rounded-xl border border-dark-600 bg-dark-800 px-4 py-2 text-white file:mr-4 file:rounded-lg file:border-0 file:bg-brand-500 file:px-4 file:py-1 file:text-sm file:font-medium file:text-white hover:file:bg-brand-400"
                  />
                  {form.image && !imageFile && (
                    <p className="mt-1 text-xs text-dark-500">{t('admin.currentImage')}: {form.image}</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={uploading}
                    className="rounded-full bg-brand-500 px-6 py-2 font-medium text-white hover:bg-brand-400 disabled:opacity-50"
                  >
                    {uploading ? '...' : t('admin.save')}
                  </button>
                  {editing && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(null)
                        setForm({
                          name: '',
                          description: '',
                          price: 0,
                          image: '',
                        })
                      }}
                      className="rounded-full border border-dark-600 px-6 py-2 text-dark-400 hover:text-white"
                    >
                      {t('admin.cancel')}
                    </button>
                  )}
                </div>
              </form>
            </motion.div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence>
                {products.map((p) => (
                  <motion.div
                    key={p.id}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="rounded-2xl border border-dark-600/50 bg-dark-800/50 p-4"
                  >
                    <img
                      src={p.image || 'https://placehold.co/200x200'}
                      alt={p.name}
                      className="h-32 w-full rounded-xl object-cover"
                    />
                    <h3 className="mt-2 font-medium text-white">{p.name}</h3>
                    <p className="text-sm text-dark-400">€{p.price.toFixed(2)}</p>
                    <div className="mt-2 flex gap-2">
                      <button
                        onClick={() => startEdit(p)}
                        className="rounded-lg bg-brand-500/20 px-3 py-1 text-sm text-brand-400 hover:bg-brand-500/30"
                      >
                        {t('admin.editProduct')}
                      </button>
                      <button
                        onClick={() => handleDeleteProduct(p.id)}
                        className="rounded-lg bg-red-500/20 px-3 py-1 text-sm text-red-400 hover:bg-red-500/30"
                      >
                        {t('admin.deleteProduct')}
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </>
        )}

        {tab === 'orders' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-4"
          >
            {orders.length === 0 ? (
              <p className="text-dark-400">{t('admin.noOrders')}</p>
            ) : (
              orders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-2xl border border-dark-600/50 bg-dark-800/50 p-6"
                >
                  <div className="flex flex-wrap justify-between gap-2">
                    <div>
                      <p className="font-medium text-white">{order.name}</p>
                      <p className="text-sm text-dark-400">{order.email}</p>
                      <p className="text-sm text-dark-400">{order.phone}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-brand-400">
                        €{order.total.toFixed(2)}
                      </p>
                      <p className="text-sm text-dark-500">
                        {order.paymentMethod}
                        {order.status && (
                          <span className={`ml-2 ${order.status === 'paid' ? 'text-brand-400' : 'text-amber-400'}`}>
                            • {order.status}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-dark-400">{order.address}</p>
                  {order.deliveryMethod && (
                    <p className="mt-1 text-sm text-dark-500">
                      {t('admin.delivery')}: {order.deliveryMethod === 'omniva' ? 'Omniva' : order.deliveryMethod === 'dpd' ? 'DPD' : 'Nova Poshta'}
                      {order.deliveryDetails && (
                        <span className="ml-1 text-dark-400">
                          ({order.deliveryDetails.name}, {order.deliveryDetails.address})
                        </span>
                      )}
                    </p>
                  )}
                  {order.stripePayment && (
                    <p className="mt-1 text-xs text-dark-600">
                      Stripe: {order.stripePayment.paymentIntentId}
                    </p>
                  )}
                  <div className="mt-2 text-sm text-dark-500">
                    {order.items.map((i) => (
                      <span key={i.id}>
                        {i.name} × {i.quantity},{' '}
                      </span>
                    ))}
                  </div>
                  <p className="mt-1 text-xs text-dark-600">
                    {new Date(order.createdAt).toLocaleString()}
                  </p>
                </div>
              ))
            )}
          </motion.div>
        )}
      </div>
    </main>
  )
}
