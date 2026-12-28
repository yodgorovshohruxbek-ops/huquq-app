import { useState } from 'react'
import { supabase } from '../../supabaseClient'
import { extractTextFromFile } from '../../fileTextExtract'

// Botdagi/fayllardagi odatiy format:
// Savol matni
// A) variant
// B) variant
// C) variant
// D) variant
// To'g'ri: B
// Izoh: ... (ixtiyoriy)
// (savollar orasida bo'sh qator)
export function parseBulkText(raw) {
  const lines = raw.split('\n')
  const blocks = []
  let cur = []
  for (const ln of lines) {
    if (ln.trim() === '') {
      if (cur.length) blocks.push(cur)
      cur = []
    } else {
      cur.push(ln)
    }
  }
  if (cur.length) blocks.push(cur)

  const rows = []
  const problems = []

  for (const b of blocks) {
    let question = null
    const opts = []
    let correct = null
    let explanation = ''

    for (const rawLn of b) {
      const ln = rawLn.trim()
      const optMatch = ln.match(/^([A-D])\)\s*(.*)$/)
      if (optMatch) {
        opts.push(optMatch[2].trim())
        continue
      }
      const correctMatch = ln.match(/^To['''`]?g['''`]?ri\s*:\s*([A-D])/i)
      if (correctMatch) {
        correct = correctMatch[1].toUpperCase()
        continue
      }
      const explainMatch = ln.match(/^Izoh\s*:\s*(.*)$/i)
      if (explainMatch) {
        explanation = explainMatch[1].trim()
        continue
      }
      if (question === null && opts.length === 0) {
        question = ln
      }
    }

    if (!question || opts.length !== 4 || correct === null) {
      problems.push({
        block: b[0]?.slice(0, 60) || "(bo'sh)",
        reason: !question ? 'savol topilmadi' : opts.length !== 4 ? `${opts.length} ta variant topildi (4 kerak)` : "to'g'ri javob belgisi topilmadi",
      })
      continue
    }

    rows.push({ question, options: opts, correct_index: 'ABCD'.indexOf(correct), explanation })
  }

  return { rows, problems }
}

export default function BulkImport({ subjectId, mockId, topicLabel, onImported }) {
  const [text, setText] = useState('')
  const [preview, setPreview] = useState(null)
  const [importing, setImporting] = useState(false)
  const [result, setResult] = useState('')
  const [extracting, setExtracting] = useState(false)
  const [extractError, setExtractError] = useState('')

  async function handleFileSelect(e) {
    const file = e.target.files[0]
    if (!file) return
    setExtractError('')
    setExtracting(true)
    try {
      const extracted = await extractTextFromFile(file)
      setText(extracted)
      setPreview(null)
      setResult('')
    } catch (err) {
      setExtractError(err.message || "Faylni o'qib bo'lmadi.")
    }
    setExtracting(false)
    e.target.value = '' // xohlasa shu faylni qayta tanlay olsin
  }

  function handlePreview() {
    setPreview(parseBulkText(text))
    setResult('')
  }

  async function handleImport() {
    if (!preview || preview.rows.length === 0) return
    setImporting(true)
    const payload = preview.rows.map((r) => ({
      topic: topicLabel,
      subject_id: subjectId ?? null,
      mock_id: mockId ?? null,
      question: r.question,
      options: r.options,
      correct_index: r.correct_index,
      explanation: r.explanation,
    }))
    const chunkSize = 500
    let inserted = 0
    for (let i = 0; i < payload.length; i += chunkSize) {
      const chunk = payload.slice(i, i + chunkSize)
      const { error } = await supabase.from('questions').insert(chunk)
      if (error) {
        setResult(`Xatolik: ${error.message} (${inserted} ta savol qo'shilgandan keyin to'xtadi)`)
        setImporting(false)
        return
      }
      inserted += chunk.length
    }
    setImporting(false)
    setResult(`${inserted} ta savol muvaffaqiyatli qo'shildi.`)
    setText('')
    setPreview(null)
    if (onImported) onImported()
  }

  return (
    <div className="stack">
      <p className="muted">
        Savollarni shu formatda joylashtiring: savol matni, so'ng <code>A)</code>–<code>D)</code> variantlari, <code>To'g'ri: B</code>, ixtiyoriy <code>Izoh: ...</code>. Har bir savol orasida bo'sh qator qoldiring.
      </p>
      <label>Fayldan yuklash (ixtiyoriy)</label>
      <input type="file" accept=".txt,.docx,.pdf" onChange={handleFileSelect} disabled={extracting} />
      {extracting && <p className="muted">Fayldan matn o'qilmoqda...</p>}
      {extractError && <div className="error-box">{extractError}</div>}
      <label>Yoki matnni to'g'ridan-to'g'ri joylashtiring</label>
      <textarea rows={10} value={text} onChange={(e) => setText(e.target.value)} placeholder={"Savol matni?\nA) variant\nB) variant\nC) variant\nD) variant\nTo'g'ri: B\nIzoh: ...\n\n(keyingi savol)"} />
      <div className="row">
        <button type="button" className="btn-secondary" style={{ width: 'auto' }} onClick={handlePreview} disabled={!text.trim()}>
          Tekshirish
        </button>
        {preview && preview.rows.length > 0 && (
          <button type="button" className="btn-primary" style={{ width: 'auto' }} onClick={handleImport} disabled={importing}>
            {importing ? 'Yuklanmoqda...' : `${preview.rows.length} ta savolni import qilish`}
          </button>
        )}
      </div>
      {preview && (
        <div>
          <p className="ok-box">{preview.rows.length} ta savol topildi va tayyor.</p>
          {preview.problems.length > 0 && (
            <div className="error-box">
              {preview.problems.length} ta blok o'qilmadi:
              <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                {preview.problems.slice(0, 10).map((p, i) => (
                  <li key={i}>"{p.block}..." — {p.reason}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
      {result && <p className="ok-box">{result}</p>}
    </div>
  )
}
