import { useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/hooks/use-auth'
import { ToastProvider } from '@/components/ui/Toast'
import { Loading } from '@/components/ui/Loading'
import { Sidebar } from '@/components/layout/Sidebar'
import LoginPage from '@/pages/login-page'
import DashboardPage from '@/pages/dashboard-page'
import FileManagerPage from '@/pages/file-manager-page'
import ProjectSettingsPage from '@/pages/project-settings-page'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1 },
  },
})

function ProtectedRoute({ children }: { children?: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth()
  if (isLoading) return <Loading message="Loading..." />
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return <>{children || <Outlet />}</>
}

function AppLayout() {
  const { user } = useAuth()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  return (
    <div className="flex h-screen overflow-hidden bg-bg">
      <Sidebar
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
        userRole={user?.role}
      />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Outlet />
      </div>
    </div>
  )
}

function AppRoutes() {
  const { isAuthenticated, isLoading } = useAuth()

  if (isLoading) return <Loading message="Loading..." />

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />}
      />
      <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/projects" element={<DashboardPage />} />
        <Route path="/projects/:projectId/files" element={<FileManagerPage />} />
        <Route path="/projects/:projectId/settings" element={<ProjectSettingsPage />} />
        {/* Legacy route redirect */}
        <Route path="/files/:projectId" element={<FileManagerPage />} />
      </Route>
    </Routes>
  )
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </ToastProvider>
    </QueryClientProvider>
  )
}

export default App
