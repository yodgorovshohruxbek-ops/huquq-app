import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './AuthContext'
import Register from './pages/Register'
import Login from './pages/Login'
import IntroTest from './pages/IntroTest'
import Dashboard from './pages/Dashboard'
import MockTest from './pages/MockTest'
import Results from './pages/Results'
import Premium from './pages/Premium'
import Help from './pages/Help'
import Admin from './pages/Admin'
import ModdaGame from './pages/ModdaGame'

function Gate({ children, requireIntro = true, requireAdmin = false }) {
  const { session, profile, profileLoading } = useAuth()

  if (session === undefined || profileLoading) {
    return <div className="shell center" style={{paddingTop:60}}>Yuklanmoqda...</div>
  }
  if (!session) return <Navigate to="/login" replace />
  if (requireAdmin && !profile?.is_admin) return <Navigate to="/dashboard" replace />
  if (requireIntro && profile && !profile.intro_done && !profile.is_admin) {
    return <Navigate to="/intro-test" replace />
  }
  return children
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/register" element={<Register />} />
          <Route path="/login" element={<Login />} />
          <Route
            path="/intro-test"
            element={
              <Gate requireIntro={false}>
                <IntroTest />
              </Gate>
            }
          />
          <Route
            path="/dashboard"
            element={
              <Gate>
                <Dashboard />
              </Gate>
            }
          />
          <Route
            path="/test"
            element={
              <Gate>
                <MockTest />
              </Gate>
            }
          />
          <Route
            path="/results"
            element={
              <Gate>
                <Results />
              </Gate>
            }
          />
          <Route
            path="/premium"
            element={
              <Gate>
                <Premium />
              </Gate>
            }
          />
          <Route
            path="/modda"
            element={
              <Gate>
                <ModdaGame />
              </Gate>
            }
          />
          <Route
            path="/help"
            element={
              <Gate>
                <Help />
              </Gate>
            }
          />
          <Route
            path="/admin/*"
            element={
              <Gate requireIntro={false} requireAdmin>
                <Admin />
              </Gate>
            }
          />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
