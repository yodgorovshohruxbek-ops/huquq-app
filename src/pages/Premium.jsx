import { useState } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../AuthContext'

const PLANS = [
  { id: 'week', label: '1 hafta', price: 19000 },
  { id: 'month', label: '1 oy', price: 69000 },
  { id: '3months', label: '3 oy', price: 199000 },
  { id: '6months', label: '6 oy', price: 399000 },
  { id: 'year', label: '1 yil', price: 799000 },
]

const CARD_NUMBER = '4067 0700 0734 6310' // Admin: bu yerga haqiqiy karta raqamingizni yozing

export default function Premium() {
  const { user, profile } = useAuth()
  const [selectedPlan, setSelectedPlan] = useState('month')
  const [receiptFile, setReceiptFile] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')

  const premiumActive = profile?.premium_until && new Date(profile.premium_until).getTime() > Date.now()

  async function submitPayment(e) {
    e.preventDefault()
    setError('')
    if (!receiptFile) {
      setError('Chek rasmini yuklang.')
      return
    }
    setSubmitting(true)
    const plan = PLANS.find((p) => p.id === selectedPlan)
    const path = `${user.id}/${Date.now()}_${receiptFile.name}`
    const { error: uploadError } = await supabase.storage.from('receipts').upload(path, receiptFile)
    if (uploadError) {
      setError("Chekni yuklashda xatolik: " + uploadError.message)
      setSubmitting(false)
      return
    }
    const { error: insertError } = await supabase.from('payments').insert({
      user_id: user.id,
      plan: plan.id,
      amount: plan.price,
      receipt_path: path,
      status: 'pending',
    })
    setSubmitting(false)
    if (insertError) {
      setError(insertError.message)
      return
    }
    setSubmitted(true)
  }

  if (premiumActive) {
    return (
      <div className="shell">
        <div className="topbar">
          <div className="brand-mark">§</div>
          <div className="brand-text"><b>Premium</b></div>
        </div>
        <div className="card center">
          <span className="pill good">Faol</span>
          <p>Sizning Premium obunangiz {new Date(profile.premium_until).toLocaleDateString('uz-UZ')} gacha amal qiladi.</p>
        </div>
      </div>
    )
  }

  if (submitted) {
    return (
      <div className="shell">
        <div className="topbar">
          <div className="brand-mark">§</div>
          <div className="brand-text"><b>Premium</b></div>
        </div>
        <div className="card center">
          <div className="ok-box">To'lov so'rovingiz yuborildi. Admin tasdiqlagach, Premium faollashadi.</div>
        </div>
      </div>
    )
  }

  const plan = PLANS.find((p) => p.id === selectedPlan)

  return (
    <div className="shell">
      <div className="topbar">
        <div className="brand-mark">§</div>
        <div className="brand-text">
          <b>Premium obuna</b>
          <span>Cheksiz test, qo'llanmalar, reklama yo'q</span>
        </div>
      </div>
      <div className="card stack">
        <div className="section-label" style={{ marginTop: 0 }}>Tarifni tanlang</div>
        <div className="row">
          {PLANS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={'tab' + (selectedPlan === p.id ? ' active' : '')}
              onClick={() => setSelectedPlan(p.id)}
            >
              {p.label} — {p.price.toLocaleString('uz-UZ')} so'm
            </button>
          ))}
        </div>

        <div className="section-label">To'lov</div>
        <p className="muted">
          <b>{plan.price.toLocaleString('uz-UZ')} so'm</b> miqdorini quyidagi kartaga o'tkazing va chek rasmini yuklang:
        </p>
        <div className="card" style={{ background: 'var(--surface-2)', fontFamily: 'var(--font-display)', fontSize: 18, textAlign: 'center' }}>
          {CARD_NUMBER}
        </div>
        {error && <div className="error-box">{error}</div>}
        <form onSubmit={submitPayment}>
          <label>Chek rasmi</label>
          <input type="file" accept="image/*" required onChange={(e) => setReceiptFile(e.target.files[0])} />
          <button className="btn-primary" disabled={submitting} type="submit">
            {submitting ? 'Yuborilmoqda...' : 'Tasdiqlashga yuborish'}
          </button>
        </form>
      </div>
    </div>
  )
}
