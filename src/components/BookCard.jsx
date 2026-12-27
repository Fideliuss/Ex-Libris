import { memo, useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useDrawer } from '../hooks/useOpenBookId'
import BookCardVisual from './BookCardVisual'
import { isPlainLeftClick } from '../lib/navigation'

function BookCard({
  book,
  selectable,
  selected,
  onToggleSelect,
  onStartSelection,
  getOrder,
}) {
  const navigate = useNavigate()
  const location = useLocation()
  const { open, bookId: openId, depth } = useDrawer()
  const isOpen = openId === book.id

  // Parcourir les livres aux flèches fait suivre la grille.
  const cardRef = useRef(null)
  useEffect(() => {
    if (isOpen) cardRef.current?.scrollIntoView({ block: 'nearest' })
  }, [isOpen])

  // La fiche s'ouvre en volet : la page actuelle reste affichée derrière
  // (`background`), avec l'ordre de ses livres pour les flèches. Un volet déjà
  // ouvert est remplacé plutôt qu'empilé.
  function handleOpen(e) {
    if (!isPlainLeftClick(e)) return
    e.preventDefault()
    navigate(`/books/${book.id}`, {
      replace: open,
      state: { background: location, order: getOrder?.() ?? [], depth },
    })
  }

  const overlay = selectable ? (
    <span
      aria-hidden="true"
      className={`absolute bottom-2 left-2 z-20 w-6 h-6 rounded-full border-2 flex items-center justify-center text-xs font-bold ${
        selected
          ? 'bg-accent border-accent text-on-accent'
          : 'bg-card/90 border-ink/30 text-transparent'
      }`}
    >
      ✓
    </span>
  ) : (
    onStartSelection && (
      <button
        type="button"
        aria-label="Sélectionner ce livre"
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          onStartSelection(book.id)
        }}
        className="absolute bottom-2 left-2 z-20 w-6 h-6 rounded-full border-2 border-ink/30 bg-card/90 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 focus:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      />
    )
  )

  const content = (
    <BookCardVisual book={book} selected={selectable ? selected : isOpen}>
      {overlay}
    </BookCardVisual>
  )

  const baseClass =
    'group relative block w-full self-start scroll-my-28 text-left rounded-[2px] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 focus-visible:ring-offset-paper'

  if (selectable) {
    return (
      <button
        ref={cardRef}
        type="button"
        onClick={() => onToggleSelect(book.id)}
        aria-pressed={selected}
        className={baseClass}
      >
        {content}
      </button>
    )
  }

  return (
    <Link ref={cardRef} to={`/books/${book.id}`} onClick={handleOpen} className={baseClass}>
      {content}
    </Link>
  )
}

// Mémoïsé : dans une grille de centaines de cartes, un changement d'état de la
// page (sélection, scroll...) ne doit re-rendre que les cartes concernées.
export default memo(BookCard)
