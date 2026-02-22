export interface Product {
  id: string
  name: string
  description: string
  price: number
  image: string
}

export interface CartItem extends Product {
  quantity: number
}

export type PaymentMethod = 'card' | 'usdt'

export type DeliveryMethod = 'omniva' | 'dpd' | 'nova_poshta'

export interface DeliveryDetails {
  id: string
  name: string
  address: string
  city: string
}

export interface StripePaymentInfo {
  sessionId: string
  paymentStatus: string
  amountTotal: number | null
  currency: string | null
  customerEmail: string | null
  paymentIntentId: string | null
}

export interface Order {
  id: string
  name: string
  email: string
  phone: string
  address: string
  deliveryMethod?: DeliveryMethod
  deliveryDetails?: DeliveryDetails | null
  paymentMethod: PaymentMethod
  items: CartItem[]
  total: number
  status?: 'pending' | 'paid'
  stripePayment?: StripePaymentInfo | null
  createdAt: string
}
