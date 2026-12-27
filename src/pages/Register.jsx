import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'

export default function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ firstName: '', lastName: '', phone: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (form.password.length < 6) {
      setError("Parol kamida 6 ta belgidan iborat bo'lishi kerak.")
      return
    }
    setLoading(true)
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
    })
    if (signUpError) {
      setError(signUpError.message)
      setLoading(false)
      return
    }
    const userId = data.user?.id
    if (userId) {
      await supabase.from('profiles').insert({
        id: userId,
        first_name: form.firstName,
        last_name: form.lastName,
        phone: form.phone,
      })
    }
    setLoading(false)
    // signUp avtomatik sessiya ham yaratadi (agar email tasdiqlash o'chirilgan bo'lsa)
    if (data.session) {
      navigate('/intro-test')
    } else {
      navigate('/login?justRegistered=1')
    }
  }

  return (
    <div className="shell">
      <div className="topbar">
        <div className="brand-mark">§</div>
        <div className="brand-text">
          <b>Huquq DTM</b>
          <span>Ro'yxatdan o'tish</span>
        </div>
      </div>
      <div className="card stack">
        <h1 className="page-title">Hisob yarating</h1>
        <p className="lede">Ro'yxatdan o'tgach, 5 ta savoldan iborat kirish testini yechasiz.</p>
        {error && <div className="error-box">{error}</div>}
        <form onSubmit={handleSubmit}>
          <label>Ism</label>
          <input required value={form.firstName} onChange={(e) => update('firstName', e.target.value)} />
          <label>Familiya</label>
          <input required value={form.lastName} onChange={(e) => update('lastName', e.target.value)} />
          <label>Telefon raqam</label>
          <input required placeholder="+998 90 123 45 67" value={form.phone} onChange={(e) => update('phone', e.target.value)} />
          <label>Email</label>
          <input required type="email" value={form.email} onChange={(e) => update('email', e.target.value)} />
          <label>Parol</label>
          <input required type="password" value={form.password} onChange={(e) => update('password', e.target.value)} />
          <button className="btn-primary" disabled={loading} type="submit">
            {loading ? 'Yuborilmoqda...' : "Ro'yxatdan o'tish"}
          </button>
        </form>
        <p className="center muted">
          Hisobingiz bormi? <Link className="link" to="/login">Kirish</Link>
        </p>
      </div>
    </div>
  )
}
