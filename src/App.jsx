import { lazy, Suspense } from 'react'
import { Routes, Route, matchPath, useLocation, useNavigationType } from 'react-router-dom'
import { AuthProvider } from './context/AuthProvider'
import { ProfileProvider } from './context/ProfileProvider'
import { LibraryDataProvider } from './context/LibraryDataProvider'
import { TutorialProvider } from './context/TutorialProvider'
import { ChangelogProvider } from './context/ChangelogProvider'
import { HouseholdViewProvider } from './context/HouseholdViewProvider'
import AppShell from './components/AppShell'
import BookDrawer from './components/BookDrawer'
import { DrawerContext } from './hooks/useOpenBookId'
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

// Une fiche, un ajout ou une modification ouverts depuis une page portent dans
// leur état de navigation cette page : elle reste affichée, ils passent en volet
// par-dessus. Sans cet état (lien direct, nouvel onglet), ce sont des pages.
function AppRoutes() {
  const location = useLocation()
  const navigationType = useNavigationType()
  const background = location.state?.background
  const drawerOpen = Boolean(background) && location.pathname.startsWith('/books/')
  const bookId = drawerOpen
    ? matchPath({ path: '/books/:id', end: false }, location.pathname)?.params.id
    : null
  const drawer = {
    open: drawerOpen,
    bookId: bookId && bookId !== 'new' ? bookId : null,
    depth: location.state?.depth ?? 0,
  }

  return (
    <DrawerContext.Provider value={drawer}>
      <ErrorBoundary>
        <Suspense fallback={<LoadingScreen />}>
          <Routes location={background ?? location}>
            <Route path="/login" element={<Login />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/mentions-legales" element={<LegalNotice />} />
            <Route path="/confidentialite" element={<PrivacyPolicy />} />
            <Route element={<AppShell navigationType={navigationType} />}>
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
          {drawerOpen && (
            <Routes>
              <Route element={<ProtectedRoute />}>
                <Route path="/books/new" element={<BookDrawer />} />
                <Route path="/books/:id" element={<BookDrawer />} />
                <Route path="/books/:id/edit" element={<BookDrawer />} />
              </Route>
            </Routes>
          )}
        </Suspense>
      </ErrorBoundary>
    </DrawerContext.Provider>
  )
}

function App() {
  useTrackSessionNavigation()
  return (
    <AuthProvider>
      <ProfileProvider>
        <LibraryDataProvider>
          <HouseholdViewProvider>
            <TutorialProvider>
              <ChangelogProvider>
                <AppRoutes />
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
