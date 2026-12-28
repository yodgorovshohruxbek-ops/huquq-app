import { useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'
import BulkImport from './BulkImport'

const EMPTY_FORM = { topic: '', question: '', options: ['', '', '', ''], correct_index: 0, explanation: '' }

export default function AdminQuestions() {
  const [rows, setRows] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)
  const [saving, setSaving] = useState(false)
  const [mode, setMode] = useState('bulk') // 'bulk' | 'single'
  const [bulkTopic, setBulkTopic] = useState('')

  async function load() {
    const { data } = await supabase.from('questions').select('*').order('created_at', { ascending: false })
    setRows(data || [])
  }

  useEffect(() => {
    load()
  }, [])

  function updateOption(i, value) {
    const opts = [...form.options]
    opts[i] = value
    setForm({ ...form, options: opts })
  }

  function startEdit(row) {
    setEditingId(row.id)
    setForm({
      topic: row.topic,
      question: row.question,
      options: row.options,
      correct_index: row.correct_index,
      explanation: row.explanation || '',
    })
  }

  function resetForm() {
    setEditingId(null)
    setForm(EMPTY_FORM)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    const payload = {
      topic: form.topic,
      question: form.question,
      options: form.options,
      correct_index: Number(form.correct_index),
      explanation: form.explanation,
    }
    if (editingId) {
      await supabase.from('questions').update(payload).eq('id', editingId)
    } else {
      await supabase.from('questions').insert(payload)
    }
    setSaving(false)
    resetForm()
    load()
  }

  async function toggleActive(row) {
    await supabase.from('questions').update({ active: !row.active }).eq('id', row.id)
    load()
  }

  async function remove(row) {
    if (!confirm("Bu savolni o'chirasizmi?")) return
    await supabase.from('questions').delete().eq('id', row.id)
    load()
  }

  return (
    <div className="stack">
      <div className="tabs">
        <button className={'tab' + (mode === 'bulk' ? ' active' : '')} onClick={() => setMode('bulk')}>Ommaviy import</button>
        <button className={'tab' + (mode === 'single' ? ' active' : '')} onClick={() => setMode('single')}>Bitta-bitta qo'shish</button>
      </div>

      {mode === 'bulk' && (
        <div className="card stack">
          <div className="section-label" style={{ marginTop: 0 }}>Mavzu (fan/mockka bog'lanmagan, eski uslub)</div>
          <input value={bulkTopic} onChange={(e) => setBulkTopic(e.target.value)} placeholder="Masalan: Fuqarolik huquqi" />
          <BulkImport topicLabel={bulkTopic || "Tasniflanmagan"} onImported={load} />
        </div>
      )}

      {mode === 'single' && (
      <div className="card">
        <div className="section-label" style={{ marginTop: 0 }}>{editingId ? 'Savolni tahrirlash' : 'Yangi savol qo\'shish'}</div>
        <form onSubmit={handleSubmit}>
          <label>Mavzu</label>
          <input required value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} />
          <label>Savol matni</label>
          <textarea required rows={2} value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} />
          {form.options.map((opt, i) => (
            <div key={i}>
              <label>{'ABCD'[i]} varianti</label>
              <input required value={opt} onChange={(e) => updateOption(i, e.target.value)} />
            </div>
          ))}
          <label>To'g'ri javob</label>
          <select value={form.correct_index} onChange={(e) => setForm({ ...form, correct_index: e.target.value })}>
            {form.options.map((_, i) => (
              <option key={i} value={i}>{'ABCD'[i]}</option>
            ))}
          </select>
          <label>Izoh (ixtiyoriy)</label>
          <textarea rows={2} value={form.explanation} onChange={(e) => setForm({ ...form, explanation: e.target.value })} />
          <div className="row">
            <button className="btn-primary" disabled={saving} type="submit">
              {saving ? 'Saqlanmoqda...' : editingId ? 'Yangilash' : "Qo'shish"}
            </button>
            {editingId && <button type="button" className="btn-secondary" onClick={resetForm}>Bekor qilish</button>}
          </div>
        </form>
      </div>
      )}

      <div className="card">
        <div className="section-label" style={{ marginTop: 0 }}>Savollar bazasi ({rows?.length ?? 0})</div>
        {!rows && <p className="muted">Yuklanmoqda...</p>}
        {rows && rows.map((r) => (
          <div key={r.id} className="row-between" style={{ borderBottom: '1px solid var(--line)', padding: '10px 0' }}>
            <div>
              <span className="pill accent">{r.topic}</span>{' '}
              {!r.active && <span className="pill bad">O'chirilgan</span>}
              <div style={{ marginTop: 4 }}>{r.question}</div>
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
