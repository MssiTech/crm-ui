import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Applications from './pages/Applications'
import NewApplication from './pages/NewApplication'
import ApplicationDetail from './pages/ApplicationDetail'
import Notifications from './pages/Notifications'
import Profile from './pages/Profile'
import Users from './pages/admin/Users'
import Kpi from './pages/Kpi'
import Guide from './pages/Guide'
import Quiz from './pages/Quiz'
import Departments from './pages/admin/Departments'
import Types from './pages/admin/Types'
import Tasks from './pages/Tasks'
import NewTask from './pages/NewTask'
import ImportTasks from './pages/ImportTasks'
import ReviewReports from './pages/ReviewReports'
import TaskDetail from './pages/TaskDetail'
import GivenTaskDetail from './pages/GivenTaskDetail'
import Explanations, { ExplanationDetail } from './pages/Explanations'
import Tickets from './pages/Tickets'
import NewTicket from './pages/NewTicket'
import TicketDetail from './pages/TicketDetail'
import TicketReport from './pages/TicketReport'
import LegalPage, { LEGAL_PATHS } from './pages/LegalPage'
import Legal from './pages/admin/Legal'
import ConsentGate from './components/ConsentGate'
import { t } from './i18n'

function RequireAdmin({ children }) {
  const { user } = useAuth()
  return user.role === 'admin' ? children : <Navigate to="/" replace />
}

// Admin va Kadr: foydalanuvchilar, bo'limlar, ariza turlari
function RequireManager({ children }) {
  const { user } = useAuth()
  return user.can_manage ? children : <Navigate to="/" replace />
}

export default function App() {
  const { user, loading } = useAuth()
  if (loading) return <div className="center-screen">{t('Yuklanmoqda…')}</div>
  if (!user) {
    return (
      <Routes>
        <Route path={LEGAL_PATHS.privacy} element={<LegalPage kind="privacy" standalone />} />
        <Route path={LEGAL_PATHS.terms} element={<LegalPage kind="terms" standalone />} />
        <Route path="*" element={<Login />} />
      </Routes>
    )
  }
  if (user.consent_required) {
    // Rozilik bermaguncha tizim yopiq (backend ham so'rovlarni rad etadi); hujjatlarni alohida ochish mumkin
    return (
      <Routes>
        <Route path={LEGAL_PATHS.privacy} element={<LegalPage kind="privacy" standalone />} />
        <Route path={LEGAL_PATHS.terms} element={<LegalPage kind="terms" standalone />} />
        <Route path="*" element={<ConsentGate />} />
      </Routes>
    )
  }
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="arizalar" element={<Applications />} />
        <Route path="arizalar/yangi" element={<NewApplication />} />
        <Route path="arizalar/:id" element={<ApplicationDetail />} />
        <Route path="topshiriqlar" element={<Tasks />} />
        <Route path="topshiriqlar/yangi" element={<NewTask />} />
        <Route path="topshiriqlar/fayldan" element={<ImportTasks />} />
        <Route path="topshiriqlar/tekshirish" element={<ReviewReports />} />
        <Route path="topshiriqlar/:id" element={<TaskDetail />} />
        <Route path="topshiriqlar/berilgan/:id" element={<GivenTaskDetail />} />
        <Route path="tushuntirish-xatlari" element={<Explanations />} />
        <Route path="ogohlantirishlarim" element={<Explanations personal />} />
        <Route path="tushuntirish-xatlari/:id" element={<ExplanationDetail />} />
        <Route path="kpi" element={<Kpi />} />
        <Route path="testlar" element={<Quiz />} />
        <Route path="qollanma" element={<Guide />} />
        <Route path="murojaatlar" element={<Tickets />} />
        <Route path="murojaatlar/yangi" element={<NewTicket />} />
        <Route path="murojaatlar/hisobot" element={<TicketReport />} />
        <Route path="murojaatlar/:id" element={<TicketDetail />} />
        <Route path="bildirishnomalar" element={<Notifications />} />
        <Route path="profil" element={<Profile />} />
        <Route path="admin/foydalanuvchilar" element={<RequireManager><Users /></RequireManager>} />
        <Route path="admin/bolimlar" element={<RequireManager><Departments /></RequireManager>} />
        <Route path="admin/ariza-turlari" element={<RequireManager><Types /></RequireManager>} />
        <Route path="admin/huquqiy-hujjatlar" element={<RequireAdmin><Legal /></RequireAdmin>} />
        <Route path={LEGAL_PATHS.privacy.slice(1)} element={<LegalPage kind="privacy" />} />
        <Route path={LEGAL_PATHS.terms.slice(1)} element={<LegalPage kind="terms" />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
