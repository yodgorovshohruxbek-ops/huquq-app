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

export default function IntroTest() {
  const { user, profile, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [questions, setQuestions] = useState(null)
  const [idx, setIdx] = useState(0)
  const [answers, setAnswers] = useState([])
  const [selected, setSelected] = useState(null)
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (profile?.intro_done) {
      navigate('/dashboard')
      return
    }
    async function load() {
      const { data } = await supabase.from('intro_questions').select('*').eq('active', true)
      const pool = shuffle(data || []).slice(0, 5)
      if (pool.length === 0) {
        // Baza bo'sh bo'lsa, kirish testi o'tkazib yuboriladi
        await finishIntro([], [])
        return
      }
      setQuestions(pool)
    }
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile])

  if (!questions) return <div className="shell center" style={{ paddingTop: 60 }}>Yuklanmoqda...</div>

  const q = questions[idx]

  function selectAnswer(choiceIdx) {
    if (selected !== null) return
    setSelected(choiceIdx)
    const newAnswers = [...answers, choiceIdx]
    setAnswers(newAnswers)
    setTimeout(() => {
      if (idx < questions.length - 1) {
        setIdx(idx + 1)
        setSelected(null)
      } else {
        finishIntro(questions, newAnswers)
      }
    }, 900)
  }

  async function finishIntro(qs, ans) {
    setDone(true)
    const correctCount = qs.reduce((acc, qq, i) => (ans[i] === qq.correct_index ? acc + 1 : acc), 0)
    if (qs.length > 0 && user) {
      await supabase.from('intro_results').insert({
        user_id: user.id,
        question_ids: qs.map((qq) => qq.id),
        answers: ans,
        correct_count: correctCount,
        total: qs.length,
      })
    }
    if (user) {
      await supabase.from('profiles').update({ intro_done: true }).eq('id', user.id)
      await refreshProfile()
    }
    navigate('/dashboard')
  }

  return (
    <div className="shell">
      <div className="topbar">
        <div className="brand-mark">§</div>
        <div className="brand-text">
          <b>Kirish testi</b>
          <span>Majburiy, {questions.length} ta savol</span>
        </div>
      </div>
      <div className="card">
        <div className="row-between" style={{ marginBottom: 14 }}>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${(idx / questions.length) * 100}%` }} />
          </div>
          <span className="muted">{idx + 1} / {questions.length}</span>
        </div>
        <p style={{ fontFamily: 'var(--font-display)', fontSize: 18, lineHeight: 1.4 }}>{q.question}</p>
        <div>
          {q.options.map((opt, i) => {
            let cls = 'choice'
            if (selected !== null) {
              if (i === q.correct_index) cls += ' correct'
              else if (i === selected) cls += ' wrong'
            }
            return (
              <button key={i} type="button" className={cls} disabled={selected !== null} onClick={() => selectAnswer(i)}>
                <span className="letter">{LETTERS[i]}</span>
                <span>{opt}</span>
              </button>
            )
          })}
        </div>
        {selected !== null && q.explanation && (
          <div className="explain">
            <b>{selected === q.correct_index ? "To'g'ri." : "Noto'g'ri."}</b> {q.explanation}
          </div>
        )}
      </div>
    </div>
  )
}
