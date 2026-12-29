import { Link } from 'react-router-dom'
import { useAuth } from '../AuthContext'

function isPremiumActive(profile) {
  if (!profile?.premium_until) return false
  return new Date(profile.premium_until).getTime() > Date.now()
}

export default function Dashboard() {
  const { profile, signOut } = useAuth()
  const premium = isPremiumActive(profile)

  return (
    <div className="shell">
      <div className="topbar row-between" style={{ width: '100%' }}>
        <div className="row">
          <div className="brand-mark">§</div>
          <div className="brand-text">
            <b>Salom, {profile?.first_name || 'talaba'}!</b>
            <span>Huquq DTM</span>
          </div>
        </div>
        <button className="btn-small" onClick={signOut}>Chiqish</button>
      </div>

      <div className="card row-between">
        <div>
          <div className="section-label" style={{ margin: 0 }}>Holat</div>
          {premium ? (
            <span className="pill good">Premium — {new Date(profile.premium_until).toLocaleDateString('uz-UZ')} gacha</span>
          ) : (
            <span className="pill warn">Bepul foydalanuvchi</span>
          )}
        </div>
        {!premium && <Link to="/premium" className="btn-small accent">Premium olish</Link>}
      </div>

      <div className="section-label">Asosiy bo'limlar</div>
      <div className="menu-grid">
        <Link to="/test" className="menu-item">
          <b>📝 Test yechish</b>
          <span>Mavzu tanlab mock test</span>
        </Link>
        <Link to="/modda" className="menu-item">
          <b>🧩 Moddani tiklash</b>
          <span>Moddalarni eslab qolish o'yini</span>
        </Link>
        <Link to="/results" className="menu-item">
          <b>📊 Natijalarim</b>
          <span>Tarix va tahlil</span>
        </Link>
        <Link to="/premium" className="menu-item">
          <b>💎 Premium</b>
          <span>Cheksiz test, qo'llanmalar</span>
        </Link>
        <Link to="/help" className="menu-item">
          <b>❓ Yordam</b>
          <span>Ko'p so'raladigan savollar</span>
        </Link>
        {profile?.is_admin && (
          <Link to="/admin" className="menu-item">
            <b>⚙️ Admin panel</b>
            <span>Boshqaruv</span>
          </Link>
        )}
      </div>
    </div>
  )
}
