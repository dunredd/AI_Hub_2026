import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'
import { ChatPage } from './pages/ChatPage'
import { AutomationPage } from './pages/AutomationPage'
import { AgentPage } from './pages/AgentPage'
import { DatabasesPage } from './pages/DatabasesPage'
import { SettingsPage } from './pages/SettingsPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Navigate to="/chat" replace />} />
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/automation" element={<AutomationPage />} />
          <Route path="/agent" element={<AgentPage />} />
          <Route path="/databases" element={<DatabasesPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
