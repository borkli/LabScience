import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ConfigProvider, Spin, theme } from 'antd'
import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './App.css'
import { getCurrentUser, logout, refreshSession, type AuthUser } from './api/auth'
import { AnalysisRunChartsPage } from './features/analysis/AnalysisRunChartsPage'
import { AnalysisRunDetailPage } from './features/analysis/AnalysisRunDetailPage'
import { LoginPage } from './features/auth/LoginPage'
import { DatasetMappingPage } from './features/datasets/DatasetMappingPage'
import { ExperimentDetailPage } from './features/experiments/ExperimentDetailPage'
import { AppShell } from './features/layout/AppShell'
import { PlaceholderSectionPage } from './features/layout/PlaceholderSectionPage'
import { StudyDetailPage } from './features/studies/StudyDetailPage'
import { StudyListPage } from './features/studies/StudyListPage'
import { TemplatesPage } from './features/templates/TemplatesPage'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

function App() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isBootstrapping, setIsBootstrapping] = useState(true)

  useEffect(() => {
    async function restoreSession() {
      try {
        await refreshSession()
        const currentUser = await getCurrentUser()
        setUser(currentUser)
      } catch {
        setUser(null)
      } finally {
        setIsBootstrapping(false)
      }
    }

    void restoreSession()
  }, [])

  async function handleLogout() {
    await logout()
    setUser(null)
  }

  return (
    <ConfigProvider
      theme={{
        algorithm: theme.defaultAlgorithm,
        token: {
          colorPrimary: '#2f7d78',
          borderRadius: 8,
          fontFamily: "Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        },
      }}
    >
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          {isBootstrapping ? (
            <div className="app-boot">
              <Spin size="large" />
            </div>
          ) : (
            <Routes>
              <Route
                path="/login"
                element={user ? <Navigate to="/studies" replace /> : <LoginPage onAuthenticated={setUser} />}
              />
              <Route element={user ? <AppShell user={user} onLogout={handleLogout} /> : <Navigate to="/login" replace />}>
                <Route index element={<Navigate to="/studies" replace />} />
                <Route path="/studies" element={<StudyListPage user={user as AuthUser} />} />
                <Route path="/templates" element={<TemplatesPage />} />
                <Route path="/imports" element={<PlaceholderSectionPage title="Импорт данных" />} />
                <Route path="/analysis" element={<PlaceholderSectionPage title="Расчеты" />} />
                <Route path="/access" element={<PlaceholderSectionPage title="Доступ" />} />
                <Route path="/settings" element={<PlaceholderSectionPage title="Настройки" />} />
                <Route path="/studies/:studyId" element={<StudyDetailPage />} />
                <Route path="/studies/:studyId/experiments/:experimentId" element={<ExperimentDetailPage />} />
                <Route path="/datasets/:datasetId/mapping" element={<DatasetMappingPage />} />
                <Route path="/analysis-runs/:runId" element={<AnalysisRunDetailPage />} />
                <Route path="/analysis-runs/:runId/charts" element={<AnalysisRunChartsPage />} />
              </Route>
              <Route path="*" element={<Navigate to={user ? '/studies' : '/login'} replace />} />
            </Routes>
          )}
        </BrowserRouter>
      </QueryClientProvider>
    </ConfigProvider>
  )
}

export default App
