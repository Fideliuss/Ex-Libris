import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { useGoBack } from '../lib/navigation'
import { rememberShelf } from '../lib/shelfMotion'
import { ChevronIcon, CloseIcon } from './Icons'
import LoadingScreen from './LoadingScreen'

const BookDetail = lazy(() => import('../pages/BookDetail'))

// Un clic sur un de ces éléments garde son rôle : il ne referme pas le volet.
// Les livres de la grille sont des liens (ou des boutons en sélection).
const KEEPS_OPEN = 'a, button, input, select, textarea, label, [role="dialog"]'

const ICON_BUTTON =
  'w-9 h-9 shrink-0 flex items-center justify-center rounded-full text-ink/70 hover:bg-ink/5 hover:text-accent disabled:opacity-30 disabled:pointer-events-none focus:outline-none focus-visible:ring-2 focus-visible:ring-accent'

// Fiche d'un livre en volet, au-dessus de la page d'où on l'a ouverte (plein
// écran sous 1024 px). La page derrière reste utilisable : cliquer un autre
// livre remplace celui du volet, cliquer dans le vide le referme. Les flèches suivent la liste affichée au
// moment de l'ouverture, reçue dans l'état de navigation.
export default function BookDrawer() {
  const { id } = useParams()
  const { state } = useLocation()
  const navigate = useNavigate()
  const { background, order = [] } = state
  const close = useGoBack(`${background.pathname}${background.search}`)

  const index = order.indexOf(id)
  const prevId = index > 0 ? order[index - 1] : null
  const nextId = index >= 0 && index < order.length - 1 ? order[index + 1] : null

  // replace : parcourir des livres n'empile pas d'historique, un seul
  // « Retour » referme le volet.
  const goTo = useCallback(
    (bookId) => {
      // entre deux tomes d'une série, l'étagère s'anime
      rememberShelf(bookId)
      navigate(`/books/${bookId}`, { replace: true, state })
    },
    [navigate, state],
  )

  // Phase de capture : passe avant la fenêtre ouverte par-dessus (couverture
  // agrandie, note rapide), qui est donc encore là et garde la touche.
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      if (document.querySelector('[aria-modal="true"]')) return
      if (e.key === 'Escape') {
        close()
        return
      }
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return
      if (e.key === 'ArrowLeft' && prevId) goTo(prevId)
      if (e.key === 'ArrowRight' && nextId) goTo(nextId)
    }
    window.addEventListener('keydown', handleKeyDown, true)
    return () => window.removeEventListener('keydown', handleKeyDown, true)
  }, [close, goTo, prevId, nextId])

  // Un clic dans le vide de la page referme le volet. L'appui doit aussi avoir
  // commencé dans le vide : sélectionner du texte de la fiche et relâcher à
  // côté ne la ferme pas. Phase de capture : avant que le clic ne change le DOM.
  const pressedOnEmpty = useRef(false)
  useEffect(() => {
    const isEmptySpace = (target) => target instanceof Element && !target.closest(KEEPS_OPEN)
    function handlePointerDown(e) {
      pressedOnEmpty.current = isEmptySpace(e.target)
    }
    function handleClick(e) {
      if (pressedOnEmpty.current && isEmptySpace(e.target)) close()
      pressedOnEmpty.current = false
    }
    window.addEventListener('pointerdown', handlePointerDown, true)
    window.addEventListener('click', handleClick, true)
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown, true)
      window.removeEventListener('click', handleClick, true)
    }
  }, [close])

  // Le clavier passe dans le volet à l'ouverture, puis revient où il était.
  const panelRef = useRef(null)
  useEffect(() => {
    const previous = document.activeElement
    panelRef.current?.focus({ preventScroll: true })
    return () => previous?.focus?.({ preventScroll: true })
  }, [])

  // emplacement de l'en-tête où la fiche pose son bouton « Modifier »
  const [actionsSlot, setActionsSlot] = useState(null)

  return (
    <aside
      ref={panelRef}
      tabIndex={-1}
      role="dialog"
      aria-label="Fiche du livre"
      className="drawer-right fixed inset-y-0 right-0 z-40 flex w-full flex-col bg-card shadow-2xl lg:w-[clamp(560px,52vw,880px)] lg:border-l lg:border-ink/10 focus:outline-none"
    >
      <div className="flex items-center gap-1 border-b border-ink/10 px-4 py-3">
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
        <button type="button" onClick={close} aria-label="Fermer la fiche" className={ICON_BUTTON}>
          <CloseIcon />
        </button>
      </div>

      <div key={id} className="flex-1 overflow-y-auto overscroll-contain">
        <Suspense fallback={<LoadingScreen fullScreen={false} />}>
          <BookDetail drawer={{ actionsSlot, goTo, close }} />
        </Suspense>
      </div>
    </aside>
  )
}
