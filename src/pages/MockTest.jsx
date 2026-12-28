import { useEffect, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../AuthContext'

const LETTERS = ['A', 'B', 'C', 'D']

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export default function MockTest() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [stage, setStage] = useState('subjects') // subjects | mocks | quiz | result
  const [subjects, setSubjects] = useState(null)
  const [selectedSubject, setSelectedSubject] = useState(null)
  const [mocks, setMocks] = useState(null)
  const [selectedMock, setSelectedMock] = useState(null)
  const [quiz, setQuiz] = useState(null)
  const [totalRemaining, setTotalRemaining] = useState(null)
  const timerRef = useRef(null)

  useEffect(() => {
    async function load() {
      const { data } = await supabase.from('subjects').select('*').eq('active', true).order('created_at', { ascending: true })
      setSubjects(data || [])
    }
    load()
  }, [])

  async function openSubject(s) {
    setSelectedSubject(s)
    setMocks(null)
    setStage('mocks')
    const { data } = await supabase
      .from('mocks')
      .select('*, questions:questions(count)')
      .eq('subject_id', s.id)
      .eq('active', true)
      .order('created_at', { ascending: true })
    setMocks(data || [])
  }

  async function startMock(m) {
    const { data } = await supabase.from('questions').select('*').eq('mock_id', m.id).eq('active', true)
    const pool = shuffle(data || [])
    setSelectedMock(m)
    setQuiz({
      questions: pool,
      idx: 0,
      answers: new Array(pool.length).fill(null),
      selected: null,
      startedAt: Date.now(),
    })
    if (m.minutes) {
      setTotalRemaining(m.minutes * 60)
    } else {
      setTotalRemaining(null)
    }
    setStage('quiz')
  }

  // Umumiy mock vaqti (agar belgilangan bo'lsa)
  useEffect(() => {
    if (stage !== 'quiz' || totalRemaining === null) return
    timerRef.current = setInterval(() => {
      setTotalRemaining((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current)
          finishQuiz(true)
          return 0
        }
        return t - 1
      })
    }, 1000)
    return () => clearInterval(timerRef.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage])

  function selectAnswer(choiceIdx) {
    if (quiz.selected !== null) return
    const newAnswers = [...quiz.answers]
    newAnswers[quiz.idx] = choiceIdx
    setQuiz({ ...quiz, selected: choiceIdx, answers: newAnswers })
  }

  function nextQuestion() {
    if (quiz.idx < quiz.questions.length - 1) {
      setQuiz({ ...quiz, idx: quiz.idx + 1, selected: null })
    } else {
      finishQuiz(false)
    }
  }

  async function finishQuiz(timedOut) {
    clearInterval(timerRef.current)
    const correctCount = quiz.questions.reduce(
      (acc, q, i) => (quiz.answers[i] === q.correct_index ? acc + 1 : acc),
      0
    )
    const elapsed = Math.round((Date.now() - quiz.startedAt) / 1000)
    if (user) {
      await supabase.from('mock_results').insert({
        user_id: user.id,
        topics: [`${selectedSubject.name} — ${selectedMock.title}`],
        subject_id: selectedSubject.id,
        mock_id: selectedMock.id,
        question_ids: quiz.questions.map((q) => q.id),
        answers: quiz.answers.map((a) => (a === null ? -1 : a)),
        correct_count: correctCount,
        total: quiz.questions.length,
        elapsed_seconds: elapsed,
      })
    }
    setQuiz({ ...quiz, correctCount, elapsed, timedOut })
    setStage('result')
  }

  function formatClock(sec) {
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return `${m}:${String(s).padStart(2, '0')}`
  }

  // ===== 1: Fan tanlash =====
  if (stage === 'subjects') {
    return (
      <div className="shell">
        <div className="topbar">
          <div className="brand-mark">§</div>
          <div className="brand-text">
            <b>Fan tanlang</b>
            <span>Qaysi fandan test yechamiz?</span>
          </div>
        </div>
        <div className="card">
          {!subjects && <p className="muted">Yuklanmoqda...</p>}
          {subjects && subjects.length === 0 && <p className="muted">Hozircha fan qo'shilmagan.</p>}
          <div className="menu-grid">
            {subjects && subjects.map((s) => (
              <button key={s.id} type="button" className="menu-item" onClick={() => openSubject(s)}>
                <b>{s.name}</b>
                <span>Mock testlarni ko'rish</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // ===== 2: Mock tanlash =====
  if (stage === 'mocks') {
    return (
      <div className="shell">
        <div className="topbar">
          <div className="brand-mark">§</div>
          <div className="brand-text">
            <b>{selectedSubject.name}</b>
            <span>Mock testni tanlang</span>
          </div>
        </div>
        <button className="btn-secondary" style={{ marginBottom: 14 }} onClick={() => setStage('subjects')}>← Fanlar</button>
        <div className="card">
          {!mocks && <p className="muted">Yuklanmoqda...</p>}
          {mocks && mocks.length === 0 && <p className="muted">Bu fanda hali mock test yo'q.</p>}
          {mocks && mocks.map((m) => {
            const count = m.questions?.[0]?.count ?? 0
            return (
              <div key={m.id} className="row-between" style={{ borderBottom: '1px solid var(--line)', padding: '12px 0' }}>
                <div>
                  <b>{m.title}</b>
                  <div className="muted">{count} ta savol · {m.minutes ? `${m.minutes} daqiqa` : 'vaqt chegarasisiz'}</div>
                </div>
                <button className="btn-small accent" disabled={count === 0} onClick={() => startMock(m)}>Boshlash</button>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  // ===== 3: Test jarayoni =====
  if (stage === 'quiz') {
    const q = quiz.questions[quiz.idx]
    return (
      <div className="shell">
        <div className="topbar">
          <div className="brand-mark">§</div>
          <div className="brand-text">
            <b>{selectedMock.title}</b>
            <span>{selectedSubject.name}</span>
          </div>
        </div>
        <div className="card">
          <div className="row-between" style={{ marginBottom: 14 }}>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${(quiz.idx / quiz.questions.length) * 100}%` }} />
            </div>
            <span className="muted">{quiz.idx + 1} / {quiz.questions.length}</span>
            {totalRemaining !== null && (
              <span className={'pill ' + (totalRemaining <= 60 ? 'bad' : 'accent')}>⏱ {formatClock(totalRemaining)}</span>
            )}
          </div>
          <p style={{ fontFamily: 'var(--font-display)', fontSize: 18, lineHeight: 1.4 }}>{q.question}</p>
          <div>
            {q.options.map((opt, i) => {
              let cls = 'choice'
              if (quiz.selected !== null) {
                if (i === q.correct_index) cls += ' correct'
                else if (i === quiz.selected) cls += ' wrong'
              }
              return (
                <button key={i} type="button" className={cls} disabled={quiz.selected !== null} onClick={() => selectAnswer(i)}>
                  <span className="letter">{LETTERS[i]}</span>
                  <span>{opt}</span>
                </button>
              )
            })}
          </div>
          {quiz.selected !== null && q.explanation && (
            <div className="explain">
              <b>{quiz.selected === q.correct_index ? "To'g'ri." : "Noto'g'ri."}</b> {q.explanation}
            </div>
          )}
          {quiz.selected !== null && (
            <button className="btn-primary" style={{ marginTop: 14 }} onClick={nextQuestion}>
              {quiz.idx === quiz.questions.length - 1 ? "Natijani ko'rish" : 'Keyingi savol'}
            </button>
          )}
        </div>
      </div>
    )
  }

  // ===== 4: Natija =====
  const pct = Math.round((quiz.correctCount / quiz.questions.length) * 100)
  return (
    <div className="shell">
      <div className="topbar">
        <div className="brand-mark">§</div>
        <div className="brand-text"><b>Natija</b></div>
      </div>
      <div className="card center">
        {quiz.timedOut && <p className="pill warn" style={{ marginBottom: 10 }}>Vaqt tugadi</p>}
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 42, fontWeight: 700 }}>{pct}%</div>
        <p className="muted">{quiz.correctCount} / {quiz.questions.length} to'g'ri · {formatClock(quiz.elapsed)}</p>
      </div>
      <button className="btn-secondary" onClick={() => navigate('/dashboard')}>Bosh sahifaga qaytish</button>
      <button className="btn-primary" style={{ marginTop: 10 }} onClick={() => setStage('subjects')}>
        Yangi test boshlash
      </button>
    </div>
  )
}
