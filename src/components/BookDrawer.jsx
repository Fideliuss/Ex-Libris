import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { useGoBack } from '../lib/navigation'
import { rememberShelf } from '../lib/shelfMotion'
import { BackIcon, ChevronIcon, CloseIcon } from './Icons'
import InlineConfirm from './InlineConfirm'
import LoadingScreen from './LoadingScreen'

const BookDetail = lazy(() => import('../pages/BookDetail'))
const BookForm = lazy(() => import('../pages/BookForm'))

// Un clic sur un de ces éléments garde son rôle : il ne referme pas le volet.
// Les livres de la grille sont des liens (ou des boutons en sélection).
const CONTROLS = 'a, button, input, select, textarea, label'

const TITLES = { view: 'Fiche du livre', edit: 'Modifier le livre', add: 'Ajouter un livre' }

const ICON_BUTTON =
  'w-9 h-9 shrink-0 flex items-center justify-center rounded-full text-ink/70 hover:bg-ink/5 hover:text-accent disabled:opacity-30 disabled:pointer-events-none focus:outline-none focus-visible:ring-2 focus-visible:ring-accent'

// Volet au-dessus de la page d'où on l'a ouvert (plein écran sous 1024 px) :
// fiche d'un livre, sa modification, ou l'ajout d'un livre. La page derrière
// reste utilisable : cliquer un autre livre remplace celui du volet, cliquer
// dans le vide le referme. Les flèches de la fiche suivent la liste affichée au
// moment de l'ouverture, reçue dans l'état de navigation. Une saisie non
// enregistrée n'est jamais abandonnée sans confirmation.
export default function BookDrawer() {
  const { id } = useParams()
  const { state, pathname, key } = useLocation()
  const navigate = useNavigate()
  const { background, order = [], depth = 0 } = state
  const mode = pathname === '/books/new' ? 'add' : pathname.endsWith('/edit') ? 'edit' : 'view'
  const home = `${background.pathname}${background.search}`
  // la modification s'empile sur la fiche : fermer saute les deux
  const close = useGoBack(home, depth + 1)
  const back = useGoBack(home)

  const index = order.indexOf(id)
  const prevId = index > 0 ? order[index - 1] : null
  const nextId = index >= 0 && index < order.length - 1 ? order[index + 1] : null

  // replace : parcourir des livres n'empile pas d'historique.
  const goTo = useCallback(
    (bookId) => {
      // entre deux tomes d'une série, l'étagère s'anime
      rememberShelf(bookId)
      navigate(`/books/${bookId}`, { replace: true, state })
    },
    [navigate, state],
  )

  const edit = () => navigate(`/books/${id}/edit`, { state: { ...state, depth: depth + 1 } })

  // Saisie en cours dans le formulaire, et action en attente de confirmation
  // (liée à l'écran qui l'a demandée).
  const dirtyRef = useRef(false)
  const setDirty = useCallback((dirty) => {
    dirtyRef.current = dirty
  }, [])
  const [pending, setPending] = useState(null)
  const confirming = pending?.pathname === pathname

  const leave = useCallback(
    (action) => {
      if (dirtyRef.current) setPending({ pathname, action })
      else action()
    },
    [pathname],
  )

  // depuis le formulaire : retour à la fiche, ou fermeture à l'ajout
  const cancel = () => leave(mode === 'add' ? close : back)

  function confirmLeave() {
    setPending(null)
    pending.action()
  }

  // Fermeture ou rechargement de l'onglet : le navigateur pose la question.
  useEffect(() => {
    function warn(e) {
      if (!dirtyRef.current) return
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [])

  // Phase de capture : passe avant la fenêtre ouverte par-dessus (couverture
  // agrandie, note rapide), qui est donc encore là et garde la touche.
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      if (document.querySelector('[aria-modal="true"]')) return
      if (e.key === 'Escape') {
        // une liste de suggestions ouverte se ferme d'abord
        if (document.activeElement?.matches('[role="combobox"][aria-expanded="true"]')) return
        if (confirming) setPending(null)
        else leave(close)
        return
      }
      if (mode !== 'view') return
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return
      if (e.key === 'ArrowLeft' && prevId) goTo(prevId)
      if (e.key === 'ArrowRight' && nextId) goTo(nextId)
    }
    window.addEventListener('keydown', handleKeyDown, true)
    return () => window.removeEventListener('keydown', handleKeyDown, true)
  }, [close, leave, confirming, mode, goTo, prevId, nextId])

  // Clics hors du volet. Sans saisie, un clic dans le vide le referme ; l'appui
  // doit aussi avoir commencé dehors (du texte sélectionné dans la fiche et
  // relâché à côté ne la ferme pas). Avec une saisie en cours, le clic est
  // retenu : abandonner suit le lien cliqué, sinon ferme le volet. Phase de
  // capture : avant que le clic n'atteigne sa cible.
  const panelRef = useRef(null)
  const pressedOutside = useRef(false)
  const following = useRef(false)
  useEffect(() => {
    const isOutside = (target) =>
      target instanceof Element &&
      !panelRef.current.contains(target) &&
      !target.closest('[aria-modal="true"]')
    function handlePointerDown(e) {
      pressedOutside.current = isOutside(e.target)
    }
    // la page derrière ne prend pas le focus : y taper changerait son adresse
    // et fermerait le volet
    function handleMouseDown(e) {
      if (dirtyRef.current && isOutside(e.target)) e.preventDefault()
    }
    function handleClick(e) {
      const started = pressedOutside.current
      pressedOutside.current = false
      if (following.current || !isOutside(e.target)) return
      const control = e.target.closest(CONTROLS)
      if (!control && !started) return
      if (!dirtyRef.current) {
        if (!control) close()
        return
      }
      e.preventDefault()
      e.stopPropagation()
      const link = e.target.closest('a')
      const follow = () => {
        following.current = true
        link.click()
        following.current = false
      }
      setPending({ pathname, action: link ? follow : close })
    }
    window.addEventListener('pointerdown', handlePointerDown, true)
    window.addEventListener('mousedown', handleMouseDown, true)
    window.addEventListener('click', handleClick, true)
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown, true)
      window.removeEventListener('mousedown', handleMouseDown, true)
      window.removeEventListener('click', handleClick, true)
    }
  }, [close, pathname])

  // Le clavier passe dans le volet à l'ouverture, puis revient où il était.
  useEffect(() => {
    const previous = document.activeElement
    panelRef.current?.focus({ preventScroll: true })
    return () => previous?.focus?.({ preventScroll: true })
  }, [])

  // de la fiche au formulaire, le bouton cliqué disparaît avec le focus
  useEffect(() => {
    if (!panelRef.current.contains(document.activeElement)) {
      panelRef.current.focus({ preventScroll: true })
    }
  }, [mode])

  // emplacement de l'en-tête où la fiche pose son bouton « Modifier »
  const [actionsSlot, setActionsSlot] = useState(null)

  return (
    <aside
      ref={panelRef}
      tabIndex={-1}
      role="dialog"
      aria-label={TITLES[mode]}
      className="drawer-right fixed inset-y-0 right-0 z-40 flex w-full flex-col bg-card shadow-2xl lg:w-[clamp(560px,52vw,880px)] lg:border-l lg:border-ink/10 focus:outline-none"
    >
      <div className="flex items-center gap-1 border-b border-ink/10 px-4 py-3">
        {mode === 'view' ? (
          <>
            <button
              type="button"
              onClick={() => goTo(prevId)}
              disabled={!prevId}
              aria-label="Livre précédent"
              className={ICON_BUTTON}
            >
              <span className="rotate-90">
                <ChevronIcon />
              </span>
            </button>
            <button
              type="button"
              onClick={() => goTo(nextId)}
              disabled={!nextId}
              aria-label="Livre suivant"
              className={ICON_BUTTON}
            >
              <span className="-rotate-90">
                <ChevronIcon />
              </span>
            </button>
            {index >= 0 && (
              <span className="ml-1 font-mono text-xs text-ink/70">
                {index + 1} / {order.length}
              </span>
            )}
            <div ref={setActionsSlot} className="ml-auto flex items-center" />
          </>
        ) : (
          <>
            {mode === 'edit' && (
              <button
                type="button"
                onClick={cancel}
                aria-label="Retour à la fiche"
                title="Retour à la fiche"
                className={ICON_BUTTON}
              >
                <BackIcon />
              </button>
            )}
            <h2 className="mr-auto pl-2 font-serif text-lg font-semibold">{TITLES[mode]}</h2>
          </>
        )}
        <button
          type="button"
          onClick={() => leave(close)}
          aria-label="Fermer le volet"
          className={ICON_BUTTON}
        >
          <CloseIcon />
        </button>
      </div>

      {confirming && (
        <div role="alert" className="border-b border-stamp/40 bg-stamp/5 px-4 py-3">
          <InlineConfirm
            message="Quitter sans enregistrer les modifications ?"
            confirmLabel="Quitter"
            onCancel={() => setPending(null)}
            onConfirm={confirmLeave}
          />
        </div>
      )}

      <div
        key={mode === 'view' ? id : key}
        className="flex-1 overflow-y-auto overscroll-contain"
      >
        <Suspense fallback={<LoadingScreen fullScreen={false} />}>
          {mode === 'view' ? (
            <BookDetail drawer={{ actionsSlot, goTo, close, edit }} />
          ) : (
            <BookForm
              drawer={{
                setDirty,
                // après un enregistrement : de retour à la fiche, ou fermé
                done: mode === 'add' ? close : back,
                cancel,
                removed: close,
              }}
            />
          )}
        </Suspense>
      </div>
    </aside>
  )
}
