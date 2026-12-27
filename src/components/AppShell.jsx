import { Suspense, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { withoutFilters } from '../hooks/useCollectionFilters'
import { useHouseholdBooks } from '../hooks/useHouseholdBooks'
import { useDrawerLink } from '../hooks/useOpenBookId'
import { useSignOut } from '../hooks/useSignOut'
import { isBookIncomplete } from '../lib/bookCompleteness'
import { safeSession } from '../lib/safeStorage'
import { primaryButtonClass } from '../lib/ui'
import HouseholdSwitchBadge from './HouseholdSwitchBadge'
import LoadingScreen from './LoadingScreen'
import Logo from './Logo'

// Pages qui montrent la bibliothèque d'un membre du foyer : ce sont les
// seules où le sélecteur de foyer a un effet.
const HOUSEHOLD_PATHS = ['/', '/stats', '/succes']

const NAV_BASE =
  'inline-flex items-center gap-1.5 h-10 border-b-2 text-sm whitespace-nowrap rounded-t-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-accent'
const NAV_ACTIVE = 'border-accent text-ink font-medium'
const NAV_IDLE = 'border-transparent text-ink/70 hover:text-accent'

// Coque commune : la barre du haut pour un utilisateur connecté, puis la page.
// Sans session (page vitrine sur "/"), seule la page est rendue.
// `navigationType` vient d'App.jsx : sous des <Routes location={...}>, le
// routeur annonce toujours "POP".
export default function AppShell({ navigationType }) {
  const { session } = useAuth()
  const { pathname } = useLocation()

  // La barre reste à l'écran pendant le défilement : on peut donc changer de
  // page depuis le milieu d'une liste, et la suivante doit s'ouvrir en haut.
  // La collection ("/") restaure elle-même sa position, et "Retour" (POP)
  // laisse faire le navigateur.
  useLayoutEffect(() => {
    if (navigationType !== 'POP' && pathname !== '/') window.scrollTo(0, 0)
  }, [pathname, navigationType])

  return (
    <>
      {session && <AppHeader />}
      {/* Suspense propre à la page : la barre reste en place pendant le
          chargement du code d'une page encore jamais visitée. */}
      <Suspense fallback={<LoadingScreen fullScreen={!session} />}>
        <Outlet />
      </Suspense>
    </>
  )
}

function AppHeader() {
  const { user } = useAuth()
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const handleSignOut = useSignOut()
  const { members, ownerId, setOwnerId, isMine, books, loading } = useHouseholdBooks()
  const onCollection = pathname === '/'
  const drawerLink = useDrawerLink()

  // Filtres et tri de la collection vivent dans son URL : on les retient pour
  // les retrouver en y revenant depuis une autre page. Gardés hors de React,
  // car la barre est remontée à chaque changement de page (voir ErrorBoundary),
  // et par compte.
  const storageKey = `ex-libris:collection-search:${user?.id}`
  const [lastSearch, setLastSearch] = useState(() => safeSession.get(storageKey) ?? '')
  if (onCollection && search !== lastSearch) setLastSearch(search)
  useEffect(() => {
    safeSession.set(storageKey, lastSearch)
  }, [storageKey, lastSearch])

  const counts = useMemo(() => {
    const owned = books.filter((book) => book.status !== 'wishlist')
    return { wishlist: books.length - owned.length, todo: owned.filter(isBookIncomplete).length }
  }, [books])

  function collectionHref(tab) {
    const params = new URLSearchParams(onCollection ? search : lastSearch)
    if (tab === 'collection') params.delete('tab')
    else params.set('tab', tab)
    const query = params.toString()
    return query ? `/?${query}` : '/'
  }

  const activeTab = onCollection ? (new URLSearchParams(search).get('tab') ?? 'collection') : null

  const links = [
    { key: 'collection', label: 'Collection', to: collectionHref('collection') },
    { key: 'wishlist', label: 'Wishlist', to: collectionHref('wishlist'), count: counts.wishlist },
    {
      key: 'todo',
      label: 'À compléter',
      to: collectionHref('todo'),
      count: counts.todo,
      title: 'Livres sans couverture, auteur, éditeur, pages ou résumé',
    },
    { key: 'stats', label: 'Statistiques', to: '/stats' },
    { key: 'succes', label: 'Succès', to: '/succes' },
  ].map((link) => ({
    ...link,
    active: link.to.startsWith('/?') || link.to === '/' ? activeTab === link.key : pathname === link.to,
  }))

  // Les filtres choisis dans une bibliothèque n'ont pas de sens dans celle
  // d'un autre membre.
  function switchOwner(memberId) {
    setOwnerId(memberId)
    setLastSearch(withoutFilters(lastSearch))
    if (onCollection) navigate({ search: withoutFilters(search) }, { replace: true })
  }

  return (
    <header className="bg-paper border-b border-ink/10 lg:sticky lg:top-0 z-30 lg:[view-transition-name:app-header]">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-6 lg:px-8 pt-3 xl:py-3">
        <Link
          to={collectionHref('collection')}
          className="flex items-center gap-2 xl:mr-6 rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Logo />
        </Link>

        <nav
          aria-label="Navigation principale"
          className="order-last w-full flex flex-wrap gap-x-5 xl:order-none xl:w-auto xl:gap-x-8"
        >
          {links.map((link) => (
            <Link
              key={link.key}
              to={link.to}
              title={link.title}
              replace={onCollection && link.active}
              onClick={onCollection ? () => window.scrollTo(0, 0) : undefined}
              aria-current={link.active ? 'page' : undefined}
              className={`${NAV_BASE} ${link.active ? NAV_ACTIVE : NAV_IDLE}`}
            >
              {link.label}
              {link.count > 0 && <span className="font-mono text-xs text-ink/70">{link.count}</span>}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3 ml-auto">
          {members.length > 1 && HOUSEHOLD_PATHS.includes(pathname) && (
            <HouseholdSwitchBadge
              members={members}
              selectedId={ownerId}
              onSelect={switchOwner}
              currentUserId={user.id}
            />
          )}
          {isMine && !loading && pathname !== '/books/new' && (
            <Link
              to="/books/new"
              {...drawerLink}
              className={`hidden sm:inline-flex items-center gap-1.5 shrink-0 rounded-full px-4 py-2 text-sm ${primaryButtonClass}`}
            >
              <span className="text-base leading-none" aria-hidden="true">
                +
              </span>
              Ajouter un livre
            </Link>
          )}
          <div className="relative group shrink-0">
            <Link
              to="/account"
              title={user?.email}
              aria-label="Mon compte"
              className="w-9 h-9 rounded-full border border-ink/20 font-mono text-sm flex items-center justify-center hover:border-accent hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {user?.email?.[0]?.toUpperCase() ?? '?'}
            </Link>
            <div className="absolute right-0 top-full pt-1 w-40 opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-opacity">
              <div className="rounded-sm border border-ink/10 bg-card shadow-sm py-1">
                <Link
                  to="/account"
                  className="block px-3 py-2 text-sm text-ink/70 hover:bg-ink/5 hover:text-ink focus:outline-none focus-visible:bg-ink/5"
                >
                  Mon compte
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="block w-full text-left px-3 py-2 text-sm text-ink/70 hover:bg-ink/5 hover:text-stamp focus:outline-none focus-visible:bg-ink/5"
                >
                  Déconnexion
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
