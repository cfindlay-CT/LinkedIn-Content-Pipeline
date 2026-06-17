import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Profile from './pages/Profile'

// More pages (Home, Draft, Schedule) will be added in later phases.
// For now we redirect / to /profile so we can verify Phase 2 end to end.
export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-950 text-white">
        <Routes>
          <Route path="/profile" element={<Profile />} />
          <Route path="*" element={<Navigate to="/profile" replace />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}
