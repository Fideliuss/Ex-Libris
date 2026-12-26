import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthProvider'
import { ProfileProvider } from './context/ProfileProvider'
import { LibraryDataProvider } from './context/LibraryDataProvider'
import { TutorialProvider } from './context/TutorialProvider'
import { ChangelogProvider } from './context/ChangelogProvider'
import { HouseholdViewProvider } from './context/HouseholdViewProvider'
import AppShell from './components/AppShell'
import ProtectedRoute from './components/ProtectedRoute'
import LoadingScreen from './components/LoadingScreen'
import ErrorBoundary from './components/ErrorBoundary'
import UpdatePrompt from './components/UpdatePrompt'
import { useTrackSessionNavigation } from './lib/navigation'

// Découpage par route : chaque page part dans son propre chunk, chargé au
// premier accès à son URL plutôt que d'être bundlé pour tout le monde dans
// le fichier principal (le service worker les précache ensuite en fond, donc
// les visites suivantes restent instantanées).
const Home = lazy(() => import('./pages/Home'))
const Login = lazy(() => import('./pages/Login'))
const ResetPassword = lazy(() => import('./pages/ResetPassword'))
const Account = lazy(() => import('./pages/Account'))
const BookForm = lazy(() => import('./pages/BookForm'))
const BookDetail = lazy(() => import('./pages/BookDetail'))
const Stats = lazy(() => import('./pages/Stats'))
const Achievements = lazy(() => import('./pages/Achievements'))
const LegalNotice = lazy(() => import('./pages/LegalNotice'))
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'))

function App() {
  useTrackSessionNavigation()
  return (
    <AuthProvider>
      <ProfileProvider>
        <LibraryDataProvider>
          <HouseholdViewProvider>
            <TutorialProvider>
              <ChangelogProvider>
                <ErrorBoundary>
                  <Suspense fallback={<LoadingScreen />}>
                    <Routes>
                      <Route path="/login" element={<Login />} />
                      <Route path="/reset-password" element={<ResetPassword />} />
                      <Route path="/mentions-legales" element={<LegalNotice />} />
                      <Route path="/confidentialite" element={<PrivacyPolicy />} />
                      <Route element={<AppShell />}>
                        <Route path="/" element={<Home />} />
                        <Route element={<ProtectedRoute />}>
                          <Route path="/account" element={<Account />} />
                          <Route path="/books/new" element={<BookForm />} />
                          <Route path="/books/:id" element={<BookDetail />} />
                          <Route path="/books/:id/edit" element={<BookForm />} />
                          <Route path="/stats" element={<Stats />} />
                          <Route path="/succes" element={<Achievements />} />
                        </Route>
                      </Route>
                    </Routes>
                  </Suspense>
                </ErrorBoundary>
                <UpdatePrompt />
              </ChangelogProvider>
            </TutorialProvider>
          </HouseholdViewProvider>
        </LibraryDataProvider>
      </ProfileProvider>
    </AuthProvider>
  )
}

export default App
