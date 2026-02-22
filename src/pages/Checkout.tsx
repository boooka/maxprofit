import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { useCart } from '@/context/CartContext'
import { ordersApi, stripeApi, addressApi, pickupPointsApi } from '@/api'
import type { PickupPoint } from '@/api'
import type { PaymentMethod, DeliveryMethod } from '@/types'

const CHECKOUT_DRAFT_KEY = 'maxprofit_checkout_draft'

/** Нормализует строку для поиска: снимает диакритику (Š→S, Ą→A и т.д.) и приводит к нижнему регистру. */
function normalizeForSearch(s: string): string {
  if (typeof s !== 'string') return ''
  return s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim()
}

function loadCheckoutDraft(): Partial<{
  form: { name: string; email: string; phone: string; address: string; deliveryMethod: DeliveryMethod; paymentMethod: PaymentMethod }
  deliveryType: 'door' | 'parcel_locker'
  selectedCity: string | null
  citySearch: string
  pickupSearch: string
  selectedPickup: PickupPoint | null
  addressValidated: boolean | null
}> | null {
  try {
    const raw = sessionStorage.getItem(CHECKOUT_DRAFT_KEY)
    if (!raw) return null
    const draft = JSON.parse(raw)
    sessionStorage.removeItem(CHECKOUT_DRAFT_KEY)
    return draft
  } catch {
    return null
  }
}

function saveCheckoutDraft(data: {
  form: { name: string; email: string; phone: string; address: string; deliveryMethod: string; paymentMethod: string }
  deliveryType: string
  selectedCity: string | null
  citySearch: string
  pickupSearch: string
  selectedPickup: PickupPoint | null
  addressValidated: boolean | null
}) {
  try {
    sessionStorage.setItem(CHECKOUT_DRAFT_KEY, JSON.stringify(data))
  } catch {
    // ignore
  }
}

/** Поле ввода с кнопкой очистки; при очистке вызывается тот же onChange с пустой строкой и опционально onClear. */
function ClearableInput({
  value,
  onChange,
  onClear,
  className = '',
  ...props
}: {
  value: string
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  onClear?: () => void
} & React.InputHTMLAttributes<HTMLInputElement>) {
  const handleClear = () => {
    onChange({ target: { value: '' } } as React.ChangeEvent<HTMLInputElement>)
    onClear?.()
  }
  return (
    <div className="relative">
      <input
        value={value}
        onChange={onChange}
        className={`${className} ${value ? 'pr-10' : ''}`}
        {...props}
      />
      {value ? (
        <button
          type="button"
          onClick={handleClear}
          className="absolute right-3 top-1/2 min-h-[44px] min-w-[44px] -translate-y-1/2 flex items-center justify-center rounded-full text-dark-400 hover:text-white hover:bg-dark-600"
          aria-label="Clear"
        >
          ×
        </button>
      ) : null}
    </div>
  )
}

export function Checkout() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { items, totalPrice, clearCart } = useCart()
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [pickupSearch, setPickupSearch] = useState('')
  const [pickupResults, setPickupResults] = useState<PickupPoint[]>([])
  const [selectedPickup, setSelectedPickup] = useState<PickupPoint | null>(null)
  const [pickupLoading, setPickupLoading] = useState(false)
  const [showPickupResults, setShowPickupResults] = useState(false)
  const pickupRef = useRef<HTMLDivElement>(null)
  const [phoneError, setPhoneError] = useState<string | null>(null)
  const [addressValidating, setAddressValidating] = useState(false)
  const [addressValidated, setAddressValidated] = useState<boolean | null>(null)
  const [addressSuggestions, setAddressSuggestions] = useState<string[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const addressRef = useRef<HTMLDivElement>(null)
  const [deliveryType, setDeliveryType] = useState<'door' | 'parcel_locker'>('door')
  const [citySearch, setCitySearch] = useState('')
  const [cities, setCities] = useState<string[]>([])
  const [citiesLoading, setCitiesLoading] = useState(false)
  const [selectedCity, setSelectedCity] = useState<string | null>(null)
  const [showCityList, setShowCityList] = useState(false)
  const cityRef = useRef<HTMLDivElement>(null)
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    deliveryMethod: 'omniva' as DeliveryMethod,
    paymentMethod: 'card' as PaymentMethod,
  })

  useEffect(() => {
    const draft = loadCheckoutDraft()
    if (!draft) return
    if (draft.form) setForm(draft.form)
    if (draft.deliveryType) setDeliveryType(draft.deliveryType)
    if (draft.selectedCity != null) setSelectedCity(draft.selectedCity)
    if (draft.citySearch != null) setCitySearch(draft.citySearch)
    if (draft.pickupSearch != null) setPickupSearch(draft.pickupSearch)
    if (draft.selectedPickup != null) setSelectedPickup(draft.selectedPickup)
    if (draft.addressValidated != null) setAddressValidated(draft.addressValidated)
  }, [])

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        addressRef.current &&
        !addressRef.current.contains(e.target as Node) &&
        showSuggestions
      ) {
        setShowSuggestions(false)
        if (addressSuggestions.length > 0 && addressValidated !== true) {
          setAddressValidated(false)
        }
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showSuggestions, addressSuggestions.length, addressValidated])

  useEffect(() => {
    setSelectedPickup(null)
    setPickupSearch('')
    setPickupResults([])
    setSelectedCity(null)
    setCitySearch('')
    setCities([])
  }, [form.deliveryMethod])

  useEffect(() => {
    if (deliveryType !== 'parcel_locker') return
    let cancelled = false
    setCitiesLoading(true)
    setCities([])
    pickupPointsApi.getCities(form.deliveryMethod, 'LT')
      .then((list) => {
        if (!cancelled) {
          setCities(Array.isArray(list) ? list : [])
          setShowCityList(true)
        }
      })
      .catch(() => { if (!cancelled) setCities([]) })
      .finally(() => { if (!cancelled) setCitiesLoading(false) })
    return () => { cancelled = true }
  }, [deliveryType, form.deliveryMethod])

  useEffect(() => {
    if (pickupSearch.trim().length < 1) {
      setPickupResults([])
      return
    }
    const timer = setTimeout(async () => {
      setPickupLoading(true)
      try {
        const results = await pickupPointsApi.search(
          form.deliveryMethod,
          'LT',
          pickupSearch.trim(),
          selectedCity || undefined
        )
        setPickupResults(results)
        setShowPickupResults(true)
      } catch {
        setPickupResults([])
      } finally {
        setPickupLoading(false)
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [pickupSearch, form.deliveryMethod, selectedCity])

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      const target = e.target as Node
      if (pickupRef.current && !pickupRef.current.contains(target)) setShowPickupResults(false)
      if (cityRef.current && !cityRef.current.contains(target)) setShowCityList(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const handleSelectCity = (city: string) => {
    setSelectedCity(city)
    setCitySearch(city)
    setShowCityList(false)
    setSelectedPickup(null)
    setPickupSearch('')
  }

  const handleSelectPickup = (point: PickupPoint) => {
    setSelectedPickup(point)
    setPickupSearch(point.displayAddress ?? `${point.address}, ${point.city}`)
    setShowPickupResults(false)
  }

  const isCityValid = (value: string): boolean => {
    const v = normalizeForSearch(value)
    return v.length > 0 && cities.some((c) => normalizeForSearch(c) === v)
  }

  const resolvePickupFromInput = async (): Promise<PickupPoint | null> => {
    const q = pickupSearch.trim()
    if (q.length < 1) return null
    const results = await pickupPointsApi.search(
      form.deliveryMethod,
      'LT',
      q,
      selectedCity || undefined
    )
    const exactId = results.find((p) => p.id === q)
    if (exactId) return exactId
    const qNorm = normalizeForSearch(q)
    const exactName = results.find((p) => normalizeForSearch(p.name ?? '') === qNorm)
    if (exactName) return exactName
    const exactDisplay = results.find(
      (p) => normalizeForSearch(p.displayAddress ?? `${p.address}, ${p.city}`) === qNorm
    )
    if (exactDisplay) return exactDisplay
    return results.length === 1 ? results[0] : null
  }

  const validatePhone = (phone: string): boolean => {
    const cleaned = phone.replace(/[\s\-().]/g, '')
    return /^\+?\d{7,15}$/.test(cleaned)
  }

  const handlePhoneBlur = () => {
    if (form.phone.trim().length === 0) {
      setPhoneError(null)
      return
    }
    if (!validatePhone(form.phone)) {
      setPhoneError(t('checkout.phoneInvalid'))
    } else {
      setPhoneError(null)
    }
  }

  const handleAddressBlur = async () => {
    if (form.address.trim().length < 5) {
      setAddressValidated(null)
      setAddressSuggestions([])
      setShowSuggestions(false)
      return
    }
    setAddressValidating(true)
    setAddressValidated(null)
    setAddressSuggestions([])
    setShowSuggestions(false)
    try {
      const { valid, suggestions, error } = await addressApi.validate(form.address)
      setAddressSuggestions(suggestions || [])
      setShowSuggestions(valid && suggestions.length > 0)
      if (!valid || suggestions.length === 0) {
        setAddressValidated(false)
        if (error === 'service_unavailable') {
          alert(t('checkout.addressServiceUnavailable'))
        }
      }
    } catch {
      setAddressValidated(false)
      alert(t('checkout.addressServiceUnavailable'))
    } finally {
      setAddressValidating(false)
    }
  }

  const handleSelectSuggestion = (suggestion: string) => {
    setForm((f) => ({ ...f, address: suggestion }))
    setAddressValidated(true)
    setShowSuggestions(false)
    setAddressSuggestions([])
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (items.length === 0) return
    if (!validatePhone(form.phone)) {
      setPhoneError(t('checkout.phoneInvalid'))
      return
    }

    if (deliveryType === 'door') {
      if (form.address.trim().length < 5) {
        alert(t('checkout.addressValidateRequired'))
        return
      }
      if (addressValidated !== true) {
        if (addressValidated === false) alert(t('checkout.addressInvalid'))
        else alert(t('checkout.addressValidateRequired'))
        return
      }
    }

    let resolvedPickup: PickupPoint | null = null
    if (deliveryType === 'parcel_locker') {
      if (!isCityValid(selectedCity ? selectedCity : citySearch)) {
        alert(t('checkout.cityNotInList'))
        return
      }
      resolvedPickup = selectedPickup
      if (!resolvedPickup && pickupSearch.trim().length >= 2) {
        setLoading(true)
        try {
          resolvedPickup = await resolvePickupFromInput()
        } catch {
          resolvedPickup = null
        } finally {
          setLoading(false)
        }
      }
      if (!resolvedPickup) {
        alert(t('checkout.pickupNotInList'))
        return
      }
    }

    setLoading(true)
    try {
      const deliveryDetails =
        deliveryType === 'parcel_locker' && resolvedPickup
          ? { id: resolvedPickup.id, name: resolvedPickup.name, address: resolvedPickup.address, city: resolvedPickup.city }
          : null
      const addressForOrder = deliveryType === 'door' ? form.address : (resolvedPickup ? `${resolvedPickup.name}, ${resolvedPickup.address}, ${resolvedPickup.city}` : form.address)
      if (form.paymentMethod === 'card') {
        const { url } = await stripeApi.createCheckoutSession({
          ...form,
          address: addressForOrder,
          deliveryMethod: form.deliveryMethod,
          deliveryDetails,
          origin: window.location.origin,
          items: items.map((i) => ({
            id: i.id,
            name: i.name,
            price: i.price,
            quantity: i.quantity,
            image: i.image,
          })),
          total: totalPrice,
        })
        if (url) {
          saveCheckoutDraft({
            form,
            deliveryType,
            selectedCity,
            citySearch,
            pickupSearch,
            selectedPickup,
            addressValidated,
          })
          window.location.href = url
        }
        return
      }
      await ordersApi.create({
        ...form,
        address: addressForOrder,
        deliveryMethod: form.deliveryMethod,
        deliveryDetails,
        items,
        total: totalPrice,
      })
      setSuccess(true)
      clearCart()
      setTimeout(() => navigate('/catalog'), 2000)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Ошибка при оформлении заказа')
    } finally {
      setLoading(false)
    }
  }

  if (items.length === 0 && !success) {
    navigate('/cart')
    return null
  }

  if (success) {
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
          <p className="mt-2 text-dark-400">Перенаправление в каталог...</p>
        </motion.div>
      </main>
    )
  }

  const paymentMethods: { value: PaymentMethod; label: string }[] = [
    { value: 'card', label: t('checkout.card') },
    { value: 'usdt', label: t('checkout.usdt') },
  ]

  const deliveryMethods: { value: DeliveryMethod; label: string }[] = [
    { value: 'omniva', label: t('checkout.omniva') },
    { value: 'dpd', label: t('checkout.dpd') },
  ]

  return (
    <main className="min-h-screen pt-20 pb-16 sm:pt-24">
      <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 text-2xl font-bold text-white sm:mb-8 sm:text-4xl"
        >
          {t('checkout.title')}
        </motion.h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <label className="block text-sm font-medium text-dark-400">
              {t('checkout.name')}
            </label>
            <ClearableInput
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="mt-2 w-full min-h-[48px] rounded-xl border border-dark-600 bg-dark-800 px-4 py-3 text-base text-white placeholder-dark-500 focus:border-brand-500 focus:outline-none"
              placeholder="Иван Иванов"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <label className="block text-sm font-medium text-dark-400">
              {t('checkout.email')}
            </label>
            <ClearableInput
              required
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className="mt-2 w-full min-h-[48px] rounded-xl border border-dark-600 bg-dark-800 px-4 py-3 text-base text-white placeholder-dark-500 focus:border-brand-500 focus:outline-none"
              placeholder="email@example.com"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <label className="block text-sm font-medium text-dark-400">
              {t('checkout.phone')}
            </label>
            <ClearableInput
              required
              type="tel"
              value={form.phone}
              onChange={(e) => {
                setForm((f) => ({ ...f, phone: e.target.value }))
                setPhoneError(null)
              }}
              onClear={() => setPhoneError(null)}
              onBlur={handlePhoneBlur}
              className={`mt-2 w-full min-h-[48px] rounded-xl border bg-dark-800 px-4 py-3 text-base text-white placeholder-dark-500 focus:outline-none ${
                phoneError
                  ? 'border-red-500'
                  : 'border-dark-600 focus:border-brand-500'
              }`}
              placeholder="+370 600 00000"
            />
            {phoneError && (
              <p className="mt-1 text-sm text-red-400">{phoneError}</p>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.22 }}
          >
            <label className="block text-sm font-medium text-dark-400">
              {t('checkout.deliveryType')}
            </label>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <label
                className={`flex min-h-[52px] cursor-pointer items-center gap-3 rounded-xl border p-4 transition-colors ${
                  deliveryType === 'door'
                    ? 'border-brand-500 bg-brand-500/10'
                    : 'border-dark-600 bg-dark-800 hover:border-dark-500'
                }`}
              >
                <input
                  type="radio"
                  name="deliveryType"
                  checked={deliveryType === 'door'}
                  onChange={() => setDeliveryType('door')}
                  className="sr-only"
                />
                <span className="text-white">{t('checkout.deliveryDoor')}</span>
              </label>
              <label
                className={`flex min-h-[52px] cursor-pointer items-center gap-3 rounded-xl border p-4 transition-colors ${
                  deliveryType === 'parcel_locker'
                    ? 'border-brand-500 bg-brand-500/10'
                    : 'border-dark-600 bg-dark-800 hover:border-dark-500'
                }`}
              >
                <input
                  type="radio"
                  name="deliveryType"
                  checked={deliveryType === 'parcel_locker'}
                  onChange={() => setDeliveryType('parcel_locker')}
                  className="sr-only"
                />
                <span className="text-white">{t('checkout.deliveryParcelLocker')}</span>
              </label>
            </div>
          </motion.div>

          {deliveryType === 'door' && (
            <motion.div
              ref={addressRef}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="relative"
            >
              <label className="block text-sm font-medium text-dark-400">
                {t('checkout.address')}
              </label>
              <div className="relative">
                <textarea
                  required={deliveryType === 'door'}
                  value={form.address}
                  onChange={(e) => {
                    setForm((f) => ({ ...f, address: e.target.value }))
                    setAddressValidated(null)
                    setShowSuggestions(false)
                  }}
                  onBlur={handleAddressBlur}
                  rows={3}
                  className={`mt-2 w-full min-h-[80px] rounded-xl border bg-dark-800 px-4 py-3 text-base text-white placeholder-dark-500 focus:outline-none ${form.address ? 'pr-10' : ''} ${
                    addressValidated === true
                      ? 'border-brand-500'
                      : addressValidated === false
                        ? 'border-red-500'
                        : 'border-dark-600 focus:border-brand-500'
                  }`}
                  placeholder={t('checkout.addressPlaceholder')}
                />
                {form.address ? (
                  <button
                    type="button"
                    onClick={() => {
                      setForm((f) => ({ ...f, address: '' }))
                      setAddressValidated(null)
                      setShowSuggestions(false)
                    }}
                    className="absolute right-3 top-5 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-dark-400 hover:text-white hover:bg-dark-600"
                    aria-label="Clear"
                  >
                    ×
                  </button>
                ) : null}
              </div>
              {addressValidating && (
                <p className="mt-2 text-sm text-dark-500">
                  {t('checkout.validateAddress')}...
                </p>
              )}
              {showSuggestions && addressSuggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-full z-10 mt-1 max-h-48 overflow-auto rounded-xl border border-dark-600 bg-dark-800 shadow-xl">
                  <p className="border-b border-dark-600 px-4 py-2 text-xs text-dark-400">
                    {t('checkout.selectAddress')}
                  </p>
                  {addressSuggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault()
                        handleSelectSuggestion(s)
                      }}
                      className="block w-full px-4 py-3 text-left text-sm text-white transition-colors hover:bg-dark-600"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
              {addressValidated === true && (
                <p className="mt-2 text-sm text-brand-400">
                  ✓ {t('checkout.addressValid')}
                </p>
              )}
              {addressValidated === false && !showSuggestions && (
                <p className="mt-2 text-sm text-red-400">
                  {t('checkout.addressInvalid')}
                </p>
              )}
            </motion.div>
          )}

          {deliveryType === 'parcel_locker' && (
            <>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.26 }}
              >
                <label className="block text-sm font-medium text-dark-400">
                  {t('checkout.deliveryMethod')}
                </label>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {deliveryMethods.map((dm) => (
                    <label
                      key={dm.value}
                      className={`flex min-h-[52px] cursor-pointer items-center gap-3 rounded-xl border p-4 transition-colors ${
                        form.deliveryMethod === dm.value
                          ? 'border-brand-500 bg-brand-500/10'
                          : 'border-dark-600 bg-dark-800 hover:border-dark-500'
                      }`}
                    >
                      <input
                        type="radio"
                        name="delivery"
                        value={dm.value}
                        checked={form.deliveryMethod === dm.value}
                        onChange={() =>
                          setForm((f) => ({ ...f, deliveryMethod: dm.value }))
                        }
                        className="sr-only"
                      />
                      <span className="text-white">{dm.label}</span>
                    </label>
                  ))}
                </div>
              </motion.div>

              <motion.div
                ref={cityRef}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.27 }}
                className="relative"
              >
                <label className="block text-sm font-medium text-dark-400">
                  {t('checkout.city')}
                </label>
                <ClearableInput
                  type="text"
                  value={citySearch}
                  onChange={(e) => {
                    setCitySearch(e.target.value)
                    setSelectedCity(null)
                    setShowCityList(true)
                  }}
                  onFocus={() => setShowCityList(true)}
                  className={`mt-2 w-full min-h-[48px] rounded-xl border bg-dark-800 px-4 py-3 text-base text-white placeholder-dark-500 focus:outline-none ${
                    selectedCity
                      ? 'border-brand-500'
                      : 'border-dark-600 focus:border-brand-500'
                  }`}
                  placeholder={citiesLoading ? t('checkout.loadingCities') : t('checkout.cityPlaceholder')}
                />
                {citiesLoading && (
                  <p className="mt-1 text-sm text-dark-500">{t('checkout.loadingCities')}...</p>
                )}
                {showCityList && !citiesLoading && cities.length > 0 && (
                  <div className="absolute left-0 right-0 top-full z-10 mt-1 max-h-48 overflow-auto rounded-xl border border-dark-600 bg-dark-800 shadow-xl">
                    {cities
                      .filter(
                        (c) =>
                          !citySearch.trim() ||
                          normalizeForSearch(c).includes(normalizeForSearch(citySearch))
                      )
                      .slice(0, 50)
                      .map((c) => (
                        <button
                          key={c}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault()
                            handleSelectCity(c)
                          }}
                          className="block w-full px-4 py-3 text-left text-sm text-white transition-colors hover:bg-dark-600"
                        >
                          {c}
                        </button>
                      ))}
                  </div>
                )}
              </motion.div>

              <motion.div
                ref={pickupRef}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.29 }}
                className="relative"
              >
                <label className="block text-sm font-medium text-dark-400">
                  {t('checkout.pickupPoint')}
                </label>
                <ClearableInput
                  type="text"
                  value={pickupSearch}
                  onChange={(e) => {
                    setPickupSearch(e.target.value)
                    setSelectedPickup(null)
                  }}
                  onFocus={() => pickupResults.length > 0 && setShowPickupResults(true)}
                  className={`mt-2 w-full min-h-[48px] rounded-xl border bg-dark-800 px-4 py-3 text-base text-white placeholder-dark-500 focus:outline-none ${
                    selectedPickup
                      ? 'border-brand-500'
                      : 'border-dark-600 focus:border-brand-500'
                  }`}
                  placeholder={t('checkout.pickupSearchPlaceholder')}
                />
                {pickupLoading && (
                  <p className="mt-1 text-sm text-dark-500">{t('checkout.searching')}...</p>
                )}
                {showPickupResults && pickupResults.length > 0 && (
                  <div className="absolute left-0 right-0 top-full z-10 mt-1 max-h-48 overflow-auto rounded-xl border border-dark-600 bg-dark-800 shadow-xl">
                    {pickupResults.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault()
                          handleSelectPickup(p)
                        }}
                        className="block w-full px-4 py-3 text-left transition-colors hover:bg-dark-600"
                      >
                        <span className="text-sm font-medium text-white">
                          {p.displayAddress ?? `${p.address}, ${p.city}`}
                        </span>
                        {p.comment && (
                          <span className="block text-xs text-dark-400">{p.comment}</span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
                {selectedPickup && (
                  <div className="mt-2 space-y-2">
                    <p className="text-sm text-brand-400">
                      {selectedPickup.displayAddress ?? `${selectedPickup.address}, ${selectedPickup.city}`}
                    </p>
                    {selectedPickup.comment && (
                      <p className="text-xs text-dark-400">{selectedPickup.comment}</p>
                    )}
                    {selectedPickup.lat != null && selectedPickup.lng != null && (
                      <div className="mt-2 overflow-hidden rounded-lg border border-dark-600 bg-dark-700">
                        <iframe
                          title={t('checkout.pickupPoint')}
                          src={`https://www.openstreetmap.org/export/embed.html?bbox=${selectedPickup.lng - 0.02},${selectedPickup.lat - 0.02},${selectedPickup.lng + 0.02},${selectedPickup.lat + 0.02}&layer=mapnik&marker=${selectedPickup.lat},${selectedPickup.lng}`}
                          className="h-40 w-full border-0 sm:h-48"
                          loading="lazy"
                        />
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            </>
          )}

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <label className="block text-sm font-medium text-dark-400">
              {t('checkout.paymentMethod')}
            </label>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {paymentMethods.map((pm) => (
                <label
                  key={pm.value}
                  className={`flex min-h-[52px] cursor-pointer items-center gap-3 rounded-xl border p-4 transition-colors ${
                    form.paymentMethod === pm.value
                      ? 'border-brand-500 bg-brand-500/10'
                      : 'border-dark-600 bg-dark-800 hover:border-dark-500'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value={pm.value}
                    checked={form.paymentMethod === pm.value}
                    onChange={() =>
                      setForm((f) => ({ ...f, paymentMethod: pm.value }))
                    }
                    className="sr-only"
                  />
                  <span className="text-white">{pm.label}</span>
                </label>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="flex items-center justify-between rounded-xl border border-dark-600 bg-dark-800 p-4"
          >
            <span className="text-lg font-medium text-white">
              {t('cart.total')}
            </span>
            <span className="text-2xl font-bold text-brand-400">
              €{totalPrice.toFixed(2)}
            </span>
          </motion.div>

          <motion.button
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            type="submit"
            disabled={loading}
            className="w-full min-h-[52px] rounded-full bg-brand-500 py-4 font-semibold text-white transition-colors hover:bg-brand-400 active:scale-[0.98] disabled:opacity-50"
          >
            {loading ? '...' : t('checkout.placeOrder')}
          </motion.button>
        </form>
      </div>
    </main>
  )
}
