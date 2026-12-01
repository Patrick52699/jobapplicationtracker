import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext.jsx'
import { DataProvider } from './context/DataContext.jsx'
import AppShell from './components/AppShell.jsx'
import { LoadingScreen } from './components/ui.jsx'
import AuthPage from './pages/AuthPage.jsx'
import ApplicantDashboard from './pages/applicant/ApplicantDashboard.jsx'
import JobBoard from './pages/applicant/JobBoard.jsx'
import ApplyPage from './pages/applicant/ApplyPage.jsx'
import MyApplications from './pages/applicant/MyApplications.jsx'
import ResultPage from './pages/applicant/ResultPage.jsx'
import AdminDashboard from './pages/admin/AdminDashboard.jsx'
import AdminJobs from './pages/admin/AdminJobs.jsx'
import AdminApplicants from './pages/admin/AdminApplicants.jsx'
import { signOut } from './services/authService.js'
import { homePathFor } from './lib/helpers.js'
import './App.css'
import './portal.css'

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <LoadingScreen />
  if (!user) return <Navigate to="/login" replace />
  if (!user.role) {
    return (
      <main className="loading-screen">
        <b>Your account setup is not complete.</b>
        <button className="button button-quiet" type="button" onClick={() => signOut()}>Sign out and try again</button>
      </main>
    )
  }
  return children
}

function RequireRole({ role, children }) {
  const { user } = useAuth()
  return user.role === role ? children : <Navigate to={homePathFor(user.role)} replace />
}

function HomeRedirect() {
  const { user } = useAuth()
  return <Navigate to={homePathFor(user.role)} replace />
}

const applicant = (element) => <RequireRole role="applicant">{element}</RequireRole>
const admin = (element) => <RequireRole role="admin">{element}</RequireRole>

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<AuthPage />} />
          <Route path="/" element={<ProtectedRoute><DataProvider><AppShell /></DataProvider></ProtectedRoute>}>
            <Route index element={<HomeRedirect />} />
            <Route path="dashboard" element={applicant(<ApplicantDashboard />)} />
            <Route path="jobs" element={applicant(<JobBoard />)} />
            <Route path="jobs/:jobId" element={applicant(<ApplyPage />)} />
            <Route path="applications" element={applicant(<MyApplications />)} />
            <Route path="applications/:submissionId" element={applicant(<ResultPage />)} />
            <Route path="admin" element={admin(<AdminDashboard />)} />
            <Route path="admin/jobs" element={admin(<AdminJobs />)} />
            <Route path="admin/applicants" element={admin(<AdminApplicants />)} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
