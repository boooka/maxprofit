import { Routes, Route } from 'react-router-dom'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { Landing } from '@/pages/Landing'
import { Catalog } from '@/pages/Catalog'
import { Cart } from '@/pages/Cart'
import { Checkout } from '@/pages/Checkout'
import { CheckoutSuccess } from '@/pages/CheckoutSuccess'
import { Admin } from '@/pages/Admin'
import { About } from '@/pages/About'

function App() {
  return (
    <div className="min-h-screen bg-dark-900 text-white">
      <Navbar />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/about" element={<About />} />
        <Route path="/catalog" element={<Catalog />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/checkout/success" element={<CheckoutSuccess />} />
        <Route path="/admin" element={<Admin />} />
      </Routes>
      <Footer />
    </div>
  )
}

export default App
