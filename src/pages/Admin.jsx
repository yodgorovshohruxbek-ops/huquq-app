import { useState } from 'react'
import AdminUsers from './admin/AdminUsers'
import AdminQuestions from './admin/AdminQuestions'
import AdminPayments from './admin/AdminPayments'

export default function Admin() {
  const [tab, setTab] = useState('payments')

  return (
    <div className="shell">
      <div className="topbar">
        <div className="brand-mark">§</div>
        <div className="brand-text">
          <b>Admin panel</b>
          <span>Boshqaruv</span>
        </div>
      </div>
      <div className="tabs">
        <button className={'tab' + (tab === 'payments' ? ' active' : '')} onClick={() => setTab('payments')}>To'lovlar</button>
        <button className={'tab' + (tab === 'questions' ? ' active' : '')} onClick={() => setTab('questions')}>Savollar</button>
        <button className={'tab' + (tab === 'users' ? ' active' : '')} onClick={() => setTab('users')}>Foydalanuvchilar</button>
      </div>
      {tab === 'payments' && <AdminPayments />}
      {tab === 'questions' && <AdminQuestions />}
      {tab === 'users' && <AdminUsers />}
    </div>
  )
}
