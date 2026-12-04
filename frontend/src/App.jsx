import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './layouts/AppLayout'
import Home from './pages/Home'; import Auth from './pages/Auth'; import Dashboard from './pages/Dashboard'; import Upload from './pages/Upload'
import Results from './pages/Results'; import History from './pages/History'; import Reports from './pages/Reports'; import Settings from './pages/Settings'
const Private = ({ children }) => (localStorage.getItem('token') ? children : <Navigate to="/login" replace />)
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} /><Route path="/login" element={<Auth mode="login" />} /><Route path="/register" element={<Auth mode="register" />} />
      <Route element={<Private><AppLayout /></Private>}>
        <Route path="/dashboard" element={<Dashboard />} /><Route path="/upload" element={<Upload />} /><Route path="/analysis/:id" element={<Results />} />
        <Route path="/history" element={<History />} /><Route path="/reports" element={<Reports />} /><Route path="/settings" element={<Settings />} />
      </Route>
    </Routes>
  )
}
