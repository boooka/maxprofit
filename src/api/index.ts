import type { Product, Order } from '@/types'

const API = import.meta.env.VITE_API_URL
  ? import.meta.env.VITE_API_URL + '/api'
  : '/api'

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('admin_token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

async function fetchApi<T>(url: string, options?: RequestInit & { auth?: boolean }): Promise<T> {
  const { auth, ...rest } = options || {}
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(auth ? getAuthHeaders() : {}),
    ...(rest.headers as Record<string, string>),
  }
  const res = await fetch(`${API}${url}`, { ...rest, headers })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export const productsApi = {
  getAll: () => fetchApi<Product[]>('/products'),
  getById: (id: string) => fetchApi<Product>(`/products/${id}`),
  create: (product: Omit<Product, 'id'>) =>
    fetchApi<Product>('/products', {
      method: 'POST',
      body: JSON.stringify(product),
      auth: true,
    }),
  update: (id: string, product: Partial<Product>) =>
    fetchApi<Product>(`/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(product),
      auth: true,
    }),
  delete: (id: string) =>
    fetchApi<void>(`/products/${id}`, { method: 'DELETE', auth: true }),
}

export const ordersApi = {
  create: (order: Omit<Order, 'id' | 'createdAt'>) =>
    fetchApi<Order>('/orders', {
      method: 'POST',
      body: JSON.stringify(order),
    }),
  getAll: () => fetchApi<Order[]>('/orders', { auth: true }),
}

export const authApi = {
  login: (password: string) =>
    fetchApi<{ token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),
}

export const addressApi = {
  validate: (address: string) =>
    fetchApi<{ valid: boolean; suggestions: string[]; error?: string }>(
      '/validate-address?address=' + encodeURIComponent(address)
    ),
}

export interface PickupPoint {
  id: string
  name: string
  city: string
  address: string
  country: string
  lat: number | null
  lng: number | null
  carrier: string
  /** DPD: "{address}, {city}"; Omniva: "A5_NAME, A7_NAME, A1_NAME, A2_NAME, A3_NAME" */
  displayAddress?: string
  /** DPD: name; Omniva: comment_est | comment_lav | comment_lit */
  comment?: string | null
}

export const pickupPointsApi = {
  search: (carrier: string, country: string, search: string, city?: string | null) => {
    const params = new URLSearchParams({
      carrier,
      country,
      search: search || '',
    })
    if (city && city.trim()) params.set('city', city.trim())
    return fetchApi<PickupPoint[]>(`/pickup-points?${params}`)
  },
  getCities: (carrier: string, country: string) =>
    fetchApi<string[]>(
      `/pickup-points/cities?carrier=${encodeURIComponent(carrier)}&country=${encodeURIComponent(country)}`
    ),
}

export const uploadApi = {
  uploadImage: async (file: File): Promise<{ url: string }> => {
    const formData = new FormData()
    formData.append('image', file)
    const token = localStorage.getItem('admin_token')
    const res = await fetch(`${API}/upload`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    })
    if (!res.ok) throw new Error(await res.text())
    return res.json()
  },
}

export const stripeApi = {
  createCheckoutSession: (data: {
    name: string
    email: string
    phone: string
    address: string
    deliveryMethod?: string
    deliveryDetails?: { id: string; name: string; address: string; city: string } | null
    origin?: string
    items: { id: string; name: string; price: number; quantity: number; image: string }[]
    total: number
  }) =>
    fetchApi<{ url: string }>('/stripe/create-checkout-session', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  verifySession: (sessionId: string) =>
    fetchApi<Order>('/stripe/verify-session?session_id=' + encodeURIComponent(sessionId)),
}
