import { useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'

export default function AdminUsers() {
  const [rows, setRows] = useState(null)
  const [search, setSearch] = useState('')

  async function load() {
    const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false })
    setRows(data || [])
  }

  useEffect(() => {
    load()
  }, [])

  async function grantDays(row, days) {
    const base = row.premium_until && new Date(row.premium_until).getTime() > Date.now()
      ? new Date(row.premium_until)
      : new Date()
    const newUntil = days > 0 ? new Date(base.getTime() + days * 86400000).toISOString() : null
    await supabase.from('profiles').update({ premium_until: newUntil }).eq('id', row.id)
    load()
  }

  const filtered = (rows || []).filter((r) => {
    const q = search.toLowerCase()
    return (
      !q ||
      r.first_name?.toLowerCase().includes(q) ||
      r.last_name?.toLowerCase().includes(q) ||
      r.phone?.toLowerCase().includes(q)
    )
  })

  return (
    <div className="card">
      <div className="section-label" style={{ marginTop: 0 }}>Foydalanuvchilar ({rows?.length ?? 0})</div>
      <input placeholder="Ism, familiya yoki telefon bo'yicha qidirish" value={search} onChange={(e) => setSearch(e.target.value)} />
      {!rows && <p className="muted">Yuklanmoqda...</p>}
      {rows && filtered.map((r) => {
        const premium = r.premium_until && new Date(r.premium_until).getTime() > Date.now()
        return (
          <div key={r.id} className="row-between" style={{ borderBottom: '1px solid var(--line)', padding: '10px 0' }}>
            <div>
              <b>{r.first_name} {r.last_name}</b>{' '}
              {r.is_admin && <span className="pill accent">Admin</span>}{' '}
              {premium && <span className="pill good">Premium</span>}
              <div className="muted">{r.phone}</div>
            </div>
            <div className="row">
              <button className="btn-small accent" onClick={() => grantDays(r, 30)}>+30 kun</button>
              <button className="btn-small danger" onClick={() => grantDays(r, 0)}>Premiumni olib tashlash</button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
