import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../AuthContext'

export default function Results() {
  const { user } = useAuth()
  const [rows, setRows] = useState(null)

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('mock_results')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20)
      setRows(data || [])
    }
    if (user) load()
  }, [user])

  return (
    <div className="shell">
      <div className="topbar">
        <div className="brand-mark">§</div>
        <div className="brand-text">
          <b>Natijalarim</b>
          <span>Oxirgi 20 ta test</span>
        </div>
      </div>
      <div className="card">
        {!rows && <p className="muted">Yuklanmoqda...</p>}
        {rows && rows.length === 0 && <p className="muted">Hali test yechmagansiz.</p>}
        {rows && rows.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>Sana</th>
                <th>Mavzu</th>
                <th>Natija</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{new Date(r.created_at).toLocaleDateString('uz-UZ', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                  <td>{r.topics?.length > 2 ? 'Aralash' : r.topics?.join(', ')}</td>
                  <td>{r.correct_count}/{r.total} ({Math.round((r.correct_count / r.total) * 100)}%)</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
