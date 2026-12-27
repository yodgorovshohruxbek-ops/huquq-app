import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'

export default function Login() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)
    if (signInError) {
      setError("Email yoki parol noto'g'ri.")
      return
    }
    navigate('/dashboard')
  }

  return (
    <div className="shell">
      <div className="topbar">
        <div className="brand-mark">§</div>
        <div className="brand-text">
          <b>Huquq DTM</b>
          <span>Kirish</span>
        </div>
      </div>
      <div className="card stack">
        <h1 className="page-title">Hisobingizga kiring</h1>
        {params.get('justRegistered') && (
          <div className="ok-box">Ro'yxatdan o'tdingiz. Endi kiring.</div>
        )}
        {error && <div className="error-box">{error}</div>}
        <form onSubmit={handleSubmit}>
          <label>Email</label>
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <label>Parol</label>
          <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button className="btn-primary" disabled={loading} type="submit">
            {loading ? 'Tekshirilmoqda...' : 'Kirish'}
          </button>
        </form>
        <p className="center muted">
          Hisobingiz yo'qmi? <Link className="link" to="/register">Ro'yxatdan o'tish</Link>
        </p>
      </div>
    </div>
  )
}
