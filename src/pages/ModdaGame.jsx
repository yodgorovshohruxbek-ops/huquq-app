import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'

const ROUNDS = 5

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// Apostrof va bo'shliqlar farqini e'tiborsiz qoldiramiz
function norm(s) {
  return String(s ?? '')
    .toLowerCase()
    .replace(/[ʻʼ’‘`´]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

// "...[[qasddan]]..." -> [{type:'text'}, {type:'blank', index, word}]
function parseText(text) {
  const parts = text.split(/(\[\[.+?\]\])/).filter((p) => p !== '')
  let index = 0
  return parts.map((p) => {
    const m = p.match(/^\[\[(.+)\]\]$/)
    if (m) return { type: 'blank', index: index++, word: m[1] }
    return { type: 'text', value: p }
  })
}

function plainText(text) {
  return text.replace(/\[\[(.+?)\]\]/g, '$1')
}

// Bitta raund uchun ma'lumot tayyorlaydi
function makeRound(article, mode, difficulty) {
  const typed = difficulty !== 'oson'
  const askNumber = difficulty === 'qiyin'
  if (mode === 'blanks') {
    const segments = parseText(article.text)
    const blanks = segments
      .filter((s) => s.type === 'blank')
      .map((s) => {
        const decoys = (article.blanks?.[s.word] || []).slice(0, 3)
        return { word: s.word, options: shuffle([s.word, ...decoys]) }
      })
    return { article, mode, typed, askNumber, segments, blanks }
  }
  // So'z tartibi
  const words = plainText(article.text).split(' ')
  const tokens = words.map((text, id) => ({ id, text }))
  return { article, mode, typed, askNumber, tokens, bank: shuffle(tokens) }
}

export default function ModdaGame() {
  const [stage, setStage] = useState('setup') // setup | play | done
  const [mode, setMode] = useState('blanks') // blanks | order
  const [difficulty, setDifficulty] = useState('oson') // oson | orta | qiyin
  const [rounds, setRounds] = useState([])
  const [roundIdx, setRoundIdx] = useState(0)
  const [score, setScore] = useState(0)
  const [maxScore, setMaxScore] = useState(0)

  // Joriy raund holati
  const [answers, setAnswers] = useState([]) // blanks rejimi: har bo'sh uchun javob
  const [built, setBuilt] = useState([]) // tartib rejimi: tanlangan so'zlar (tartibda)
  const [numInput, setNumInput] = useState('')
  const [result, setResult] = useState(null)

  const [loading, setLoading] = useState(false)
  const [notice, setNotice] = useState('')

  const round = rounds[roundIdx]

  function resetRound() {
    setAnswers([])
    setBuilt([])
    setNumInput('')
    setResult(null)
  }

  // Modda matnlarini Supabase'dan olib, tasdiqlangan va faol moddalarni tanlaymiz
  async function start() {
    setNotice('')
    setLoading(true)
    const { data, error } = await supabase
      .from('articles')
      .select('id, number, title, body, blanks, explanation')
      .eq('active', true)
      .eq('verified', true)
    setLoading(false)
    if (error) {
      setNotice("Modda ma'lumotlarini yuklashda xatolik: " + error.message)
      return
    }
    if (!data || data.length === 0) {
      setNotice("Hozircha tasdiqlangan modda yo'q.")
      return
    }
    const articles = data.map((row) => ({
      id: row.id,
      number: row.number,
      title: row.title,
      text: row.body,
      blanks: row.blanks || {},
      explanation: row.explanation || '',
    }))
    const picked = shuffle(articles)
      .slice(0, ROUNDS)
      .map((a) => makeRound(a, mode, difficulty))
    setRounds(picked)
    setRoundIdx(0)
    setScore(0)
    setMaxScore(0)
    resetRound()
    setStage('play')
  }

  function chooseOption(blankIdx, value) {
    if (result) return
    setAnswers((prev) => {
      const next = [...prev]
      next[blankIdx] = value
      return next
    })
  }

  function addToBuilt(token) {
    if (result) return
    setBuilt((prev) => [...prev, token])
  }

  function removeFromBuilt(pos) {
    if (result) return
    setBuilt((prev) => prev.filter((_, i) => i !== pos))
  }

  function canSubmit() {
    if (round.mode === 'blanks') {
      const filled = round.blanks.every((_, i) => (answers[i] ?? '').toString().trim() !== '')
      if (!filled) return false
    } else if (built.length !== round.tokens.length) {
      return false
    }
    if (round.askNumber && numInput.trim() === '') return false
    return true
  }

  function submit() {
    if (!canSubmit()) return
    let points = 0
    let max = 0
    let blankOk = []
    let orderOk = []
    let numOk = null

    if (round.mode === 'blanks') {
      round.blanks.forEach((b, i) => {
        max++
        const ok = round.typed ? norm(answers[i]) === norm(b.word) : answers[i] === b.word
        blankOk.push(ok)
        if (ok) points++
      })
    } else {
      round.tokens.forEach((_, i) => {
        max++
        const ok = built[i]?.id === i
        orderOk.push(ok)
        if (ok) points++
      })
    }

    if (round.askNumber) {
      max++
      numOk = numInput.trim() === String(round.article.number)
      if (numOk) points++
    }

    setScore((s) => s + points)
    setMaxScore((m) => m + max)
    setResult({ points, max, blankOk, orderOk, numOk })
  }

  function next() {
    if (roundIdx + 1 < rounds.length) {
      setRoundIdx(roundIdx + 1)
      resetRound()
    } else {
      setStage('done')
    }
  }

  const header = (title, sub) => (
    <div className="topbar">
      <div className="brand-mark">§</div>
      <div className="brand-text">
        <b>{title}</b>
        <span>{sub}</span>
      </div>
    </div>
  )

  // ===== 1: Sozlamalar =====
  if (stage === 'setup') {
    return (
      <div className="shell">
        {header('Moddani tiklash', "Qonun moddalarini eslab qoling")}
        <Link to="/dashboard" className="btn-secondary" style={{ marginBottom: 14, display: 'block', textAlign: 'center', textDecoration: 'none' }}>
          ← Bosh sahifa
        </Link>
        <div className="card stack">
          <div className="section-label" style={{ marginTop: 0 }}>Rejim</div>
          <div className="row">
            <button type="button" className={'tab' + (mode === 'blanks' ? ' active' : '')} onClick={() => setMode('blanks')}>
              Bo'sh joy to'ldirish
            </button>
            <button type="button" className={'tab' + (mode === 'order' ? ' active' : '')} onClick={() => setMode('order')}>
              So'z tartibini tiklash
            </button>
          </div>

          <div className="section-label">Qiyinlik</div>
          <div className="row">
            {[
              ['oson', 'Oson'],
              ['orta', "O'rta"],
              ['qiyin', 'Qiyin'],
            ].map(([id, label]) => (
              <button key={id} type="button" className={'tab' + (difficulty === id ? ' active' : '')} onClick={() => setDifficulty(id)}>
                {label}
              </button>
            ))}
          </div>
          <p className="muted" style={{ fontSize: 13 }}>
            {difficulty === 'oson' && "Oson: variantlardan tanlaysiz."}
            {difficulty === 'orta' && "O'rta: so'zlarni klaviaturadan yozasiz."}
            {difficulty === 'qiyin' && "Qiyin: so'zlarni yozasiz va modda raqamini ham topasiz."}
          </p>

          {notice && <div className="error-box">{notice}</div>}
          <button type="button" className="btn-primary" onClick={start} disabled={loading}>
            {loading ? 'Yuklanmoqda...' : 'Boshlash'}
          </button>
        </div>
      </div>
    )
  }

  // ===== 3: Natija =====
  if (stage === 'done') {
    const pct = maxScore ? Math.round((score / maxScore) * 100) : 0
    return (
      <div className="shell">
        {header('Natija', `${rounds.length} ta modda`)}
        <div className="card center">
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 42, fontWeight: 700 }}>{pct}%</div>
          <p className="muted">{score} / {maxScore} ball</p>
        </div>
        <div className="card stack">
          <div className="section-label" style={{ marginTop: 0 }}>Mustahkamlash</div>
          {rounds.map((r) => (
            <div key={r.article.id} style={{ borderBottom: '1px solid var(--line)', paddingBottom: 12 }}>
              <b>Modda {r.article.number}. {r.article.title}</b>
              <p style={{ margin: '6px 0', lineHeight: 1.5 }}>{plainText(r.article.text)}</p>
              <div className="explain">{r.article.explanation}</div>
            </div>
          ))}
        </div>
        <button className="btn-secondary" onClick={() => setStage('setup')}>Sozlamalarga qaytish</button>
        <button className="btn-primary" style={{ marginTop: 10 }} onClick={start}>Yana boshlash</button>
      </div>
    )
  }

  // ===== 2: Raund =====
  const isLast = roundIdx === rounds.length - 1
  const correctText = plainText(round.article.text)

  return (
    <div className="shell">
      {header(
        `Modda ${round.askNumber ? '____' : round.article.number}`,
        `${roundIdx + 1} / ${rounds.length} · ${round.article.title}`
      )}
      <div className="card">
        <div className="row-between" style={{ marginBottom: 14 }}>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${(roundIdx / rounds.length) * 100}%` }} />
          </div>
          <span className="pill accent">{score} ball</span>
        </div>

        {round.askNumber && (
          <div style={{ marginBottom: 12 }}>
            <label>Modda raqamini kiriting</label>
            <input
              inputMode="numeric"
              value={numInput}
              disabled={!!result}
              onChange={(e) => setNumInput(e.target.value)}
              placeholder="Masalan: 104"
            />
            {result && (
              <p className={result.numOk ? 'ok-box' : 'error-box'} style={{ marginTop: 8 }}>
                {result.numOk ? "To'g'ri." : `Noto'g'ri. To'g'ri raqam: ${round.article.number}`}
              </p>
            )}
          </div>
        )}

        {/* ---- Bo'sh joy rejimi ---- */}
        {round.mode === 'blanks' && (
          <>
            <p style={{ fontFamily: 'var(--font-display)', fontSize: 17, lineHeight: 1.6 }}>
              {round.segments.map((seg, i) => {
                if (seg.type === 'text') return <span key={i}>{seg.value}</span>
                const val = answers[seg.index]
                if (round.typed) {
                  return (
                    <input
                      key={i}
                      value={val ?? ''}
                      disabled={!!result}
                      onChange={(e) => chooseOption(seg.index, e.target.value)}
                      placeholder="______"
                      style={{ width: 130, display: 'inline-block', margin: '0 4px', padding: '4px 8px' }}
                    />
                  )
                }
                return (
                  <span key={i} className="pill accent" style={{ margin: '0 4px', fontSize: 13 }}>
                    {val || '______'}
                  </span>
                )
              })}
            </p>

            {!round.typed && !result && (
              <div style={{ marginTop: 12 }}>
                {round.blanks.map((b, i) => (
                  <div key={i} style={{ marginBottom: 10 }}>
                    <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>{i + 1}-bo'sh</div>
                    <div className="row">
                      {b.options.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          className={'tab' + (answers[i] === opt ? ' active' : '')}
                          onClick={() => chooseOption(i, opt)}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {result && (
              <div style={{ marginTop: 12 }}>
                {round.blanks.map((b, i) => (
                  <div key={i} className={result.blankOk[i] ? 'ok-box' : 'error-box'} style={{ marginBottom: 8 }}>
                    {i + 1}-bo'sh: {result.blankOk[i] ? "to'g'ri" : `noto'g'ri. To'g'risi: ${b.word}`}
                    {!result.blankOk[i] && answers[i] ? ` (sizning javobingiz: ${answers[i]})` : ''}
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* ---- So'z tartibi rejimi ---- */}
        {round.mode === 'order' && (
          <>
            <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>Javob:</div>
            <div
              style={{
                minHeight: 52,
                border: '1px dashed var(--line)',
                borderRadius: 12,
                padding: 10,
                display: 'flex',
                flexWrap: 'wrap',
                gap: 6,
                marginBottom: 14,
              }}
            >
              {built.length === 0 && <span className="muted" style={{ fontSize: 13 }}>So'zlarni shu yerga tartib bilan bosing</span>}
              {built.map((t, pos) => {
                let cls = 'tab active'
                if (result) cls = 'tab' + (result.orderOk[pos] ? ' active' : '')
                return (
                  <button key={pos} type="button" className={cls} onClick={() => removeFromBuilt(pos)}>
                    {t.text}
                  </button>
                )
              })}
            </div>

            <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>So'zlar:</div>
            <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
              {round.bank
                .filter((t) => !built.some((b) => b.id === t.id))
                .map((t) => (
                  <button key={t.id} type="button" className="tab" onClick={() => addToBuilt(t)} disabled={!!result}>
                    {t.text}
                  </button>
                ))}
            </div>

            {result && (
              <div className="explain" style={{ marginTop: 12 }}>
                <b>To'g'ri tartib:</b> {correctText}
              </div>
            )}
          </>
        )}

        {/* ---- Javob / keyingi ---- */}
        {!result && (
          <button className="btn-primary" style={{ marginTop: 16 }} disabled={!canSubmit()} onClick={submit}>
            Tekshirish
          </button>
        )}

        {result && (
          <>
            <div className={result.points === result.max ? 'ok-box' : 'error-box'} style={{ marginTop: 14 }}>
              {result.points} / {result.max} ball
            </div>
            <div className="explain">
              <b>Modda {round.article.number}.</b> {round.article.explanation}
            </div>
            <button className="btn-primary" style={{ marginTop: 14 }} onClick={next}>
              {isLast ? 'Natijani ko\'rish' : 'Keyingi modda'}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
