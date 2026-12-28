import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'

const SUPPORT_CONTACT = '@huquqbot_admin' // Admin: shu yerga haqiqiy Telegram/aloqa manzilingizni yozing

export default function Help() {
  const [faqs, setFaqs] = useState(null)
  const [openId, setOpenId] = useState(null)

  useEffect(() => {
    async function load() {
      const { data } = await supabase.from('faqs').select('*').eq('active', true).order('position', { ascending: true })
      setFaqs(data || [])
    }
    load()
  }, [])

  return (
    <div className="shell">
      <div className="topbar">
        <div className="brand-mark">§</div>
        <div className="brand-text">
          <b>Yordam</b>
          <span>Ko'p so'raladigan savollar</span>
        </div>
      </div>

      <div className="card">
        {!faqs && <p className="muted">Yuklanmoqda...</p>}
        {faqs && faqs.length === 0 && <p className="muted">Hozircha savol-javoblar qo'shilmagan.</p>}
        {faqs && faqs.map((f) => {
          const isOpen = openId === f.id
          return (
            <div key={f.id} style={{ borderBottom: '1px solid var(--line)', padding: '12px 0' }}>
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? null : f.id)}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  cursor: 'pointer',
                  fontWeight: 700,
                  fontSize: 14.5,
                  color: 'var(--ink)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <span>{f.question}</span>
                <span className="muted">{isOpen ? '−' : '+'}</span>
              </button>
              {isOpen && <p className="muted" style={{ marginTop: 8 }}>{f.answer}</p>}
            </div>
          )
        })}
      </div>

      <div className="card center">
        <p className="muted">Savolingizga javob topa olmadingizmi?</p>
        <p style={{ fontWeight: 700 }}>{SUPPORT_CONTACT}</p>
      </div>
    </div>
  )
}
