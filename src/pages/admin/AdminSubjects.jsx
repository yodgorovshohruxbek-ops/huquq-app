import { useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'
import BulkImport from './BulkImport'

export default function AdminSubjects() {
  const [subjects, setSubjects] = useState(null)
  const [mocks, setMocks] = useState(null)
  const [mockQuestions, setMockQuestions] = useState(null)

  const [selectedSubject, setSelectedSubject] = useState(null)
  const [selectedMock, setSelectedMock] = useState(null)

  const [newSubjectName, setNewSubjectName] = useState('')
  const [newMockTitle, setNewMockTitle] = useState('')
  const [newMockMinutes, setNewMockMinutes] = useState('')

  async function loadSubjects() {
    const { data } = await supabase.from('subjects').select('*').order('created_at', { ascending: true })
    setSubjects(data || [])
  }

  async function loadMocks(subjectId) {
    const { data } = await supabase.from('mocks').select('*').eq('subject_id', subjectId).order('created_at', { ascending: true })
    setMocks(data || [])
  }

  async function loadMockQuestions(mockId) {
    const { data } = await supabase.from('questions').select('*').eq('mock_id', mockId).order('created_at', { ascending: true })
    setMockQuestions(data || [])
  }

  useEffect(() => {
    loadSubjects()
  }, [])

  function openSubject(s) {
    setSelectedSubject(s)
    setSelectedMock(null)
    setMocks(null)
    loadMocks(s.id)
  }

  function openMock(m) {
    setSelectedMock(m)
    setMockQuestions(null)
    loadMockQuestions(m.id)
  }

  async function addSubject(e) {
    e.preventDefault()
    if (!newSubjectName.trim()) return
    await supabase.from('subjects').insert({ name: newSubjectName.trim() })
    setNewSubjectName('')
    loadSubjects()
  }

  async function toggleSubjectActive(s) {
    await supabase.from('subjects').update({ active: !s.active }).eq('id', s.id)
    loadSubjects()
  }

  async function deleteSubject(s) {
    if (!confirm(`"${s.name}" fanini va uning barcha mocklarini o'chirasizmi?`)) return
    await supabase.from('subjects').delete().eq('id', s.id)
    setSelectedSubject(null)
    loadSubjects()
  }

  async function addMock(e) {
    e.preventDefault()
    if (!newMockTitle.trim()) return
    await supabase.from('mocks').insert({
      subject_id: selectedSubject.id,
      title: newMockTitle.trim(),
      minutes: newMockMinutes ? Number(newMockMinutes) : null,
    })
    setNewMockTitle('')
    setNewMockMinutes('')
    loadMocks(selectedSubject.id)
  }

  async function toggleMockActive(m) {
    await supabase.from('mocks').update({ active: !m.active }).eq('id', m.id)
    loadMocks(selectedSubject.id)
  }

  async function deleteMock(m) {
    if (!confirm(`"${m.title}" mockini va uning savollarini o'chirasizmi?`)) return
    await supabase.from('mocks').delete().eq('id', m.id)
    setSelectedMock(null)
    loadMocks(selectedSubject.id)
  }

  async function deleteQuestion(q) {
    if (!confirm("Bu savolni o'chirasizmi?")) return
    await supabase.from('questions').delete().eq('id', q.id)
    loadMockQuestions(selectedMock.id)
  }

  async function toggleQuestionActive(q) {
    await supabase.from('questions').update({ active: !q.active }).eq('id', q.id)
    loadMockQuestions(selectedMock.id)
  }

  // ===== Daraja 3: tanlangan mock ichidagi savollar =====
  if (selectedSubject && selectedMock) {
    return (
      <div className="stack">
        <div className="muted">
          <button className="link" onClick={() => setSelectedMock(null)}>
            ← {selectedSubject.name}
          </button>
          {' / '}{selectedMock.title}
        </div>

        <div className="card">
          <div className="section-label" style={{ marginTop: 0 }}>Savollarni ommaviy qo'shish</div>
          <BulkImport
            subjectId={selectedSubject.id}
            mockId={selectedMock.id}
            topicLabel={`${selectedSubject.name} — ${selectedMock.title}`}
            onImported={() => loadMockQuestions(selectedMock.id)}
          />
        </div>

        <div className="card">
          <div className="section-label" style={{ marginTop: 0 }}>Bu mockdagi savollar ({mockQuestions?.length ?? 0})</div>
          {!mockQuestions && <p className="muted">Yuklanmoqda...</p>}
          {mockQuestions && mockQuestions.length === 0 && <p className="muted">Hali savol yo'q. Yuqoridagi formadan qo'shing.</p>}
          {mockQuestions && mockQuestions.map((q) => (
            <div key={q.id} className="row-between" style={{ borderBottom: '1px solid var(--line)', padding: '10px 0' }}>
              <div>
                {!q.active && <span className="pill bad">O'chirilgan</span>} {q.question}
              </div>
              <div className="row">
                <button className="btn-small" onClick={() => toggleQuestionActive(q)}>{q.active ? "O'chirish" : 'Yoqish'}</button>
                <button className="btn-small danger" onClick={() => deleteQuestion(q)}>O'chirib tashlash</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  // ===== Daraja 2: tanlangan fan ichidagi mocklar =====
  if (selectedSubject) {
    return (
      <div className="stack">
        <div className="muted">
          <button className="link" onClick={() => setSelectedSubject(null)}>← Fanlar</button>
          {' / '}{selectedSubject.name}
        </div>

        <div className="card">
          <div className="section-label" style={{ marginTop: 0 }}>Yangi mock test qo'shish</div>
          <form onSubmit={addMock}>
            <label>Mock nomi</label>
            <input required value={newMockTitle} onChange={(e) => setNewMockTitle(e.target.value)} placeholder="Masalan: 1-mock" />
            <label>Vaqt chegarasi (daqiqa, ixtiyoriy)</label>
            <input type="number" min="1" value={newMockMinutes} onChange={(e) => setNewMockMinutes(e.target.value)} placeholder="Bo'sh — cheksiz" />
            <button className="btn-primary" type="submit">Mock qo'shish</button>
          </form>
        </div>

        <div className="card">
          <div className="section-label" style={{ marginTop: 0 }}>Mocklar ({mocks?.length ?? 0})</div>
          {!mocks && <p className="muted">Yuklanmoqda...</p>}
          {mocks && mocks.length === 0 && <p className="muted">Hali mock yo'q.</p>}
          {mocks && mocks.map((m) => (
            <div key={m.id} className="row-between" style={{ borderBottom: '1px solid var(--line)', padding: '10px 0' }}>
              <div>
                <b>{m.title}</b> {!m.active && <span className="pill bad">O'chirilgan</span>}
                <div className="muted">{m.minutes ? `${m.minutes} daqiqa` : 'Vaqt chegarasisiz'}</div>
              </div>
              <div className="row">
                <button className="btn-small accent" onClick={() => openMock(m)}>Savollarni boshqarish</button>
                <button className="btn-small" onClick={() => toggleMockActive(m)}>{m.active ? "O'chirish" : 'Yoqish'}</button>
                <button className="btn-small danger" onClick={() => deleteMock(m)}>O'chirib tashlash</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  // ===== Daraja 1: fanlar ro'yxati =====
  return (
    <div className="stack">
      <div className="card">
        <div className="section-label" style={{ marginTop: 0 }}>Yangi fan qo'shish</div>
        <form onSubmit={addSubject}>
          <label>Fan nomi</label>
          <input required value={newSubjectName} onChange={(e) => setNewSubjectName(e.target.value)} placeholder="Masalan: Huquq" />
          <button className="btn-primary" type="submit">Fan qo'shish</button>
        </form>
      </div>

      <div className="card">
        <div className="section-label" style={{ marginTop: 0 }}>Fanlar ({subjects?.length ?? 0})</div>
        {!subjects && <p className="muted">Yuklanmoqda...</p>}
        {subjects && subjects.length === 0 && <p className="muted">Hali fan yo'q.</p>}
        {subjects && subjects.map((s) => (
          <div key={s.id} className="row-between" style={{ borderBottom: '1px solid var(--line)', padding: '10px 0' }}>
            <div>
              <b>{s.name}</b> {!s.active && <span className="pill bad">O'chirilgan</span>}
            </div>
            <div className="row">
              <button className="btn-small accent" onClick={() => openSubject(s)}>Mocklarni boshqarish</button>
              <button className="btn-small" onClick={() => toggleSubjectActive(s)}>{s.active ? "O'chirish" : 'Yoqish'}</button>
              <button className="btn-small danger" onClick={() => deleteSubject(s)}>O'chirib tashlash</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
