import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './contexts/AuthContext'
import Login from './components/Login'
import Layout from './components/Layout'
import TodayView from './views/TodayView'
import ContactsView from './views/ContactsView'
import ContactDetailView from './views/ContactDetailView'
import TemplatesView from './views/TemplatesView'

export default function App() {
  const { session, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500 text-sm">
        Loading…
      </div>
    )
  }

  if (!session) return <Login />

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<TodayView />} />
        <Route path="contacts" element={<ContactsView />} />
        <Route path="contacts/:id" element={<ContactDetailView />} />
        <Route path="templates" element={<TemplatesView />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
