import { useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'

const PLAN_DAYS = { week: 7, month: 30, '3months': 90, '6months': 180, year: 365 }
const PLAN_LABELS = { week: '1 hafta', month: '1 oy', '3months': '3 oy', '6months': '6 oy', year: '1 yil' }

export default function AdminPayments() {
  const [rows, setRows] = useState(null)
  const [receiptUrls, setReceiptUrls] = useState({})

  async function load() {
    const { data } = await supabase
      .from('payments')
      .select('*, profiles!payments_user_id_fkey(first_name,last_name,phone)')
      .order('created_at', { ascending: false })
    setRows(data || [])
    // chek rasmlari uchun vaqtinchalik (signed) havolalar
    const urls = {}
    for (const p of data || []) {
      if (p.receipt_path) {
        const { data: signed } = await supabase.storage.from('receipts').createSignedUrl(p.receipt_path, 3600)
        if (signed) urls[p.id] = signed.signedUrl
      }
    }
    setReceiptUrls(urls)
  }

  useEffect(() => {
    load()
  }, [])

  async function approve(payment) {
    const { data: profile } = await supabase.from('profiles').select('premium_until').eq('id', payment.user_id).single()
    const base = profile?.premium_until && new Date(profile.premium_until).getTime() > Date.now()
      ? new Date(profile.premium_until)
      : new Date()
    const days = PLAN_DAYS[payment.plan] || 30
    const newUntil = new Date(base.getTime() + days * 24 * 60 * 60 * 1000)

    await supabase.from('profiles').update({ premium_until: newUntil.toISOString() }).eq('id', payment.user_id)
    await supabase.from('payments').update({ status: 'approved', reviewed_at: new Date().toISOString() }).eq('id', payment.id)
    load()
  }

  async function reject(payment) {
    await supabase.from('payments').update({ status: 'rejected', reviewed_at: new Date().toISOString() }).eq('id', payment.id)
    load()
  }

  if (!rows) return <p className="muted">Yuklanmoqda...</p>

  const pending = rows.filter((r) => r.status === 'pending')
  const reviewed = rows.filter((r) => r.status !== 'pending')

  return (
    <div className="stack">
      <div className="card">
        <div className="section-label" style={{ marginTop: 0 }}>Kutilayotgan to'lovlar ({pending.length})</div>
        {pending.length === 0 && <p className="muted">Hozircha yo'q.</p>}
        {pending.map((p) => (
          <div key={p.id} className="row-between" style={{ borderBottom: '1px solid var(--line)', padding: '12px 0' }}>
            <div>
              <b>{p.profiles?.first_name} {p.profiles?.last_name}</b>
              <div className="muted">{p.profiles?.phone} · {PLAN_LABELS[p.plan]} · {p.amount.toLocaleString('uz-UZ')} so'm</div>
              {receiptUrls[p.id] && (
                <a className="link" href={receiptUrls[p.id]} target="_blank" rel="noreferrer">Chekni ko'rish</a>
              )}
            </div>
            <div className="row">
              <button className="btn-small accent" onClick={() => approve(p)}>Tasdiqlash</button>
              <button className="btn-small danger" onClick={() => reject(p)}>Rad etish</button>
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="section-label" style={{ marginTop: 0 }}>Ko'rib chiqilganlar</div>
        <table>
          <thead>
            <tr><th>Ism</th><th>Tarif</th><th>Holat</th></tr>
          </thead>
          <tbody>
            {reviewed.map((p) => (
              <tr key={p.id}>
                <td>{p.profiles?.first_name} {p.profiles?.last_name}</td>
                <td>{PLAN_LABELS[p.plan]}</td>
                <td>
                  <span className={'pill ' + (p.status === 'approved' ? 'good' : 'bad')}>
                    {p.status === 'approved' ? 'Tasdiqlangan' : 'Rad etilgan'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
