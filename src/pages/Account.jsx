import { lazy, Suspense, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSignOut } from '../hooks/useSignOut'
import { useAuth } from '../hooks/useAuth'
import { useTutorial } from '../hooks/useTutorial'
import { useGoBack } from '../lib/navigation'
import { useEdgeFade } from '../hooks/useEdgeFade'
import { markChangelogSeen } from '../lib/profile'
import { LATEST_CHANGELOG_ID, WHATS_NEW } from '../lib/whatsNew'
import SharingPanel from '../components/SharingPanel'
import LoadingScreen from '../components/LoadingScreen'
import ThemeToggle from '../components/ThemeToggle'
import DeleteAccountSection from '../components/DeleteAccountSection'
import PersonalInfoSection from '../components/PersonalInfoSection'
import ChangelogModal from '../components/ChangelogModal'
import { APP_VERSION_LABEL } from '../lib/appVersion'
import { secondaryButtonClass, backLinkClass, cardClass } from '../lib/ui'

// Le formulaire d'issue est prérempli avec la version en ligne : sans elle, un
// bug rapporté ne dit pas sur quelle build il a été vu.
const BUG_REPORT_URL = `https://github.com/Fideliuss/Ex-Libris/issues/new?body=${encodeURIComponent(
  `Version : ${APP_VERSION_LABEL}\n\n`,
)}`

const ImportPanel = lazy(() => import('../components/ImportPanel'))
const ExportPanel = lazy(() => import('../components/ExportPanel'))

function LibrarySection() {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-medium mb-3">Importer</h3>
        <Suspense fallback={<LoadingScreen fullScreen={false} />}>
          <ImportPanel />
        </Suspense>
      </div>
      <div className="pt-4 border-t border-ink/10">
        <h3 className="text-sm font-medium mb-3">Exporter</h3>
        <Suspense fallback={<LoadingScreen fullScreen={false} />}>
          <ExportPanel />
        </Suspense>
      </div>
    </div>
  )
}

function SecuritySection() {
  const { replay } = useTutorial()
  const { user } = useAuth()
  const [showChangelog, setShowChangelog] = useState(false)

  function closeChangelog() {
    setShowChangelog(false)
    if (user) markChangelogSeen(user.id, LATEST_CHANGELOG_ID).catch(() => {})
  }

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-medium mb-2">Mot de passe</h3>
        <Link
          to="/reset-password"
          className={`inline-block rounded-full px-4 py-2 text-sm ${secondaryButtonClass}`}
        >
          Changer de mot de passe
        </Link>
      </div>
      <div>
        <h3 className="text-sm font-medium mb-2">Tutoriel</h3>
        <button
          type="button"
          onClick={replay}
          className={`rounded-full px-4 py-2 text-sm ${secondaryButtonClass}`}
        >
          Revoir le tutoriel
        </button>
      </div>
      <div>
        <h3 className="text-sm font-medium mb-2">Nouveautés</h3>
        <button
          type="button"
          onClick={() => setShowChangelog(true)}
          className={`rounded-full px-4 py-2 text-sm ${secondaryButtonClass}`}
        >
          Voir les nouveautés
        </button>
      </div>
      <div>
        <h3 className="text-sm font-medium mb-2">Un bug ?</h3>
        <a
          href={BUG_REPORT_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-block rounded-full px-4 py-2 text-sm ${secondaryButtonClass}`}
        >
          Signaler un problème
        </a>
      </div>
      <DeleteAccountSection />

      {showChangelog && <ChangelogModal entries={WHATS_NEW} onClose={closeChangelog} />}
    </div>
  )
}

export default function Account() {
  const { user } = useAuth()
  const goBack = useGoBack('/')
  const handleSignOut = useSignOut()
  const [tab, setTab] = useState('info')
  const navRef = useRef(null)
  const edgeFade = useEdgeFade(navRef)

  const tabs = [
    { key: 'info', label: 'Informations personnelles', content: <PersonalInfoSection user={user} /> },
    { key: 'partage', label: 'Partage', content: <SharingPanel user={user} /> },
    { key: 'bibliotheque', label: 'Bibliothèque', content: <LibrarySection /> },
    { key: 'apparence', label: 'Apparence', content: <ThemeToggle /> },
    { key: 'securite', label: 'Sécurité', content: <SecuritySection /> },
  ]
  const activeTab = tabs.find((t) => t.key === tab) ?? tabs[0]

  return (
    <div className="min-h-svh p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between gap-4 mb-6">
          <button
            type="button"
            onClick={goBack}
            className={backLinkClass}
          >
            ← Retour à la collection
          </button>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-accent text-on-accent font-mono text-sm flex items-center justify-center shrink-0">
              {user?.email?.[0]?.toUpperCase() ?? '?'}
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="rounded-sm border border-ink/20 px-3 py-1.5 text-sm text-ink/70 hover:border-stamp hover:text-stamp focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Se déconnecter
            </button>
          </div>
        </div>

        <h1 className="font-serif text-2xl font-semibold mb-6">Mon compte</h1>

        <div className="flex flex-col lg:flex-row gap-6">
          <div className="relative lg:contents">
            <nav
              ref={navRef}
              role="tablist"
              aria-label="Sections du compte"
              className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0 lg:w-56 shrink-0"
            >
              {tabs.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.key}
                  onClick={() => setTab(t.key)}
                  className={`shrink-0 text-left rounded-sm px-3 py-2 text-sm whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    tab === t.key
                      ? 'bg-accent text-on-accent'
                      : 'text-ink/70 hover:bg-card'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </nav>
            <div
              aria-hidden="true"
              className={`lg:hidden pointer-events-none absolute top-0 bottom-2 left-0 w-8 bg-gradient-to-r from-paper to-transparent transition-opacity ${edgeFade.left ? 'opacity-100' : 'opacity-0'}`}
            />
            <div
              aria-hidden="true"
              className={`lg:hidden pointer-events-none absolute top-0 bottom-2 right-0 w-8 bg-gradient-to-l from-paper to-transparent transition-opacity ${edgeFade.right ? 'opacity-100' : 'opacity-0'}`}
            />
          </div>

          <div
            role="tabpanel"
            className={`flex-1 min-w-0 ${cardClass} p-6`}
          >
            {activeTab.content}
          </div>
        </div>

        <p className="mt-6 text-center font-mono text-xs text-ink/70">
          Ex Libris {APP_VERSION_LABEL}
        </p>
      </div>
    </div>
  )
}
