import { useEffect, useState } from 'react'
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
  const [allQuestions, setAllQuestions] = useState([])
  const [topics, setTopics] = useState([])
  const [selectedTopics, setSelectedTopics] = useState(new Set())
  const [count, setCount] = useState(10)
  const [stage, setStage] = useState('setup') // setup | quiz | result
  const [quiz, setQuiz] = useState(null)

  useEffect(() => {
    async function load() {
      const { data } = await supabase.from('questions').select('*').eq('active', true)
      const qs = data || []
      setAllQuestions(qs)
      const uniqueTopics = [...new Set(qs.map((q) => q.topic))]
      setTopics(uniqueTopics)
      setSelectedTopics(new Set(uniqueTopics))
    }
    load()
  }, [])

  function toggleTopic(t) {
    setSelectedTopics((prev) => {
      const next = new Set(prev)
      if (next.has(t)) {
        if (next.size > 1) next.delete(t)
      } else next.add(t)
      return next
    })
  }

  const availableCount = allQuestions.filter((q) => selectedTopics.has(q.topic)).length

  function startQuiz() {
    const pool = shuffle(allQuestions.filter((q) => selectedTopics.has(q.topic))).slice(0, count)
    setQuiz({
      questions: pool,
      idx: 0,
      answers: new Array(pool.length).fill(null),
      selected: null,
      startedAt: Date.now(),
    })
    setStage('quiz')
  }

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
      finishQuiz()
    }
  }

  async function finishQuiz() {
    const correctCount = quiz.questions.reduce(
      (acc, q, i) => (quiz.answers[i] === q.correct_index ? acc + 1 : acc),
      0
    )
    const elapsed = Math.round((Date.now() - quiz.startedAt) / 1000)
    if (user) {
      await supabase.from('mock_results').insert({
        user_id: user.id,
        topics: [...selectedTopics],
        question_ids: quiz.questions.map((q) => q.id),
        answers: quiz.answers.map((a) => (a === null ? -1 : a)),
        correct_count: correctCount,
        total: quiz.questions.length,
        elapsed_seconds: elapsed,
      })
    }
    setQuiz({ ...quiz, correctCount, elapsed })
    setStage('result')
  }

  if (stage === 'setup') {
    return (
      <div className="shell">
        <div className="topbar">
          <div className="brand-mark">§</div>
          <div className="brand-text">
            <b>Test sozlamalari</b>
            <span>Mavzu va savollar sonini tanlang</span>
          </div>
        </div>
        <div className="card stack">
          <div className="section-label" style={{ marginTop: 0 }}>Mavzular</div>
          <div className="row">
            {topics.map((t) => (
              <button
                key={t}
                type="button"
                className={'tab' + (selectedTopics.has(t) ? ' active' : '')}
                onClick={() => toggleTopic(t)}
              >
                {t}
              </button>
            ))}
          </div>
          <label style={{ marginTop: 10 }}>Savollar soni</label>
          <select value={count} onChange={(e) => setCount(Number(e.target.value))}>
            {[5, 10, 15, 20].filter((n) => n <= availableCount || n === 5).map((n) => (
              <option key={n} value={Math.min(n, availableCount)}>
                {Math.min(n, availableCount)} ta savol
              </option>
            ))}
          </select>
          <button className="btn-primary" disabled={availableCount === 0} onClick={startQuiz}>
            Testni boshlash
          </button>
          {availableCount === 0 && <p className="muted center">Bu mavzularda savol topilmadi.</p>}
        </div>
      </div>
    )
  }

  if (stage === 'quiz') {
    const q = quiz.questions[quiz.idx]
    return (
      <div className="shell">
        <div className="topbar">
          <div className="brand-mark">§</div>
          <div className="brand-text">
            <b>Test</b>
            <span>{q.topic}</span>
          </div>
        </div>
        <div className="card">
          <div className="row-between" style={{ marginBottom: 14 }}>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${(quiz.idx / quiz.questions.length) * 100}%` }} />
            </div>
            <span className="muted">{quiz.idx + 1} / {quiz.questions.length}</span>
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

  // stage === 'result'
  const pct = Math.round((quiz.correctCount / quiz.questions.length) * 100)
  return (
    <div className="shell">
      <div className="topbar">
        <div className="brand-mark">§</div>
        <div className="brand-text">
          <b>Natija</b>
        </div>
      </div>
      <div className="card center">
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 42, fontWeight: 700 }}>{pct}%</div>
        <p className="muted">{quiz.correctCount} / {quiz.questions.length} to'g'ri · {Math.floor(quiz.elapsed / 60)}:{String(quiz.elapsed % 60).padStart(2, '0')}</p>
      </div>
      <button className="btn-secondary" onClick={() => navigate('/dashboard')}>Bosh sahifaga qaytish</button>
      <button className="btn-primary" style={{ marginTop: 10 }} onClick={() => { setStage('setup'); }}>
        Yangi test boshlash
      </button>
    </div>
  )
}
