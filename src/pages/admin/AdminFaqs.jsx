import { useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'

const EMPTY = { question: '', answer: '', position: 0 }

export default function AdminFaqs() {
  const [rows, setRows] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [editingId, setEditingId] = useState(null)

  async function load() {
    const { data } = await supabase.from('faqs').select('*').order('position', { ascending: true })
    setRows(data || [])
  }

  useEffect(() => {
    load()
  }, [])

  function startEdit(row) {
    setEditingId(row.id)
    setForm({ question: row.question, answer: row.answer, position: row.position })
  }

  function resetForm() {
    setEditingId(null)
    setForm(EMPTY)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const payload = { question: form.question, answer: form.answer, position: Number(form.position) || 0 }
    if (editingId) {
      await supabase.from('faqs').update(payload).eq('id', editingId)
    } else {
      await supabase.from('faqs').insert(payload)
    }
    resetForm()
    load()
  }

  async function toggleActive(row) {
    await supabase.from('faqs').update({ active: !row.active }).eq('id', row.id)
    load()
  }

  async function remove(row) {
    if (!confirm("Bu savol-javobni o'chirasizmi?")) return
    await supabase.from('faqs').delete().eq('id', row.id)
    load()
  }

  return (
    <div className="stack">
      <div className="card">
        <div className="section-label" style={{ marginTop: 0 }}>{editingId ? 'Tahrirlash' : "Yangi savol-javob qo'shish"}</div>
        <form onSubmit={handleSubmit}>
          <label>Savol</label>
          <input required value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} />
          <label>Javob</label>
          <textarea required rows={3} value={form.answer} onChange={(e) => setForm({ ...form, answer: e.target.value })} />
          <label>Tartib raqami (kichik son tepada chiqadi)</label>
          <input type="number" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} />
          <div className="row">
            <button className="btn-primary" type="submit">{editingId ? 'Yangilash' : "Qo'shish"}</button>
            {editingId && <button type="button" className="btn-secondary" onClick={resetForm}>Bekor qilish</button>}
          </div>
        </form>
      </div>

      <div className="card">
        <div className="section-label" style={{ marginTop: 0 }}>FAQ ro'yxati ({rows?.length ?? 0})</div>
        {!rows && <p className="muted">Yuklanmoqda...</p>}
        {rows && rows.map((r) => (
          <div key={r.id} className="row-between" style={{ borderBottom: '1px solid var(--line)', padding: '10px 0' }}>
            <div>
              {!r.active && <span className="pill bad">O'chirilgan</span>} <b>{r.question}</b>
              <div className="muted">{r.answer}</div>
            </div>
            <div className="row">
              <button className="btn-small" onClick={() => startEdit(r)}>Tahrirlash</button>
              <button className="btn-small" onClick={() => toggleActive(r)}>{r.active ? "O'chirish" : 'Yoqish'}</button>
              <button className="btn-small danger" onClick={() => remove(r)}>O'chirib tashlash</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
