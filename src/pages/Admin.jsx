import { useState } from 'react'
import AdminUsers from './admin/AdminUsers'
import AdminSubjects from './admin/AdminSubjects'
import AdminQuestions from './admin/AdminQuestions'
import AdminPayments from './admin/AdminPayments'
import AdminFaqs from './admin/AdminFaqs'

export default function Admin() {
  const [tab, setTab] = useState('subjects')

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
        <button className={'tab' + (tab === 'subjects' ? ' active' : '')} onClick={() => setTab('subjects')}>Fanlar va mocklar</button>
        <button className={'tab' + (tab === 'payments' ? ' active' : '')} onClick={() => setTab('payments')}>To'lovlar</button>
        <button className={'tab' + (tab === 'users' ? ' active' : '')} onClick={() => setTab('users')}>Foydalanuvchilar</button>
        <button className={'tab' + (tab === 'faqs' ? ' active' : '')} onClick={() => setTab('faqs')}>FAQ</button>
        <button className={'tab' + (tab === 'legacy' ? ' active' : '')} onClick={() => setTab('legacy')}>Eski savollar</button>
      </div>
      {tab === 'subjects' && <AdminSubjects />}
      {tab === 'payments' && <AdminPayments />}
      {tab === 'users' && <AdminUsers />}
      {tab === 'faqs' && <AdminFaqs />}
      {tab === 'legacy' && <AdminQuestions />}
    </div>
  )
}
