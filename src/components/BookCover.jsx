import { useState } from 'react'
import { STATUS_LABELS, STATUS_OUTLINE_CLASS } from '../lib/statusLabels'
import BookCoverPlaceholder from './BookCoverPlaceholder'

// Format d'une couverture sans image, et d'une image pas encore chargée.
const DEFAULT_RATIO = 2 / 3

// Couverture d'un livre avec son signe d'état. L'image garde son format : le
// cadre prend ses proportions, donc rien n'est rogné et les signes restent
// posés dessus. Il occupe un emplacement 2:3, aligné en bas, comme des livres
// sur une étagère ; `reserveSlot={false}` (la fiche) supprime cet emplacement.
// `selected` trace un contour à la couleur de l'état. `onZoom` rend l'image
// cliquable, `children` ajoute un élément par-dessus (case de sélection).
// `hideSign` retire le signe d'état là où tous les livres ont le même.
export default function BookCover({
  book,
  volume,
  selected,
  onZoom,
  hideSign = false,
  reserveSlot = true,
  className = '',
  children,
}) {
  // mémorisé avec son adresse : l'aperçu du formulaire change d'image
  const [measured, setMeasured] = useState(null)
  const ratio =
    book.cover_url && measured?.url === book.cover_url ? measured.ratio : DEFAULT_RATIO

  const image = book.cover_url && (
    <img
      src={book.cover_url}
      alt=""
      loading="lazy"
      decoding="async"
      onLoad={(e) => {
        const { naturalWidth, naturalHeight } = e.currentTarget
        if (naturalWidth && naturalHeight) {
          setMeasured({ url: book.cover_url, ratio: naturalWidth / naturalHeight })
        }
      }}
      className={`w-full h-full object-cover ${onZoom ? 'cursor-zoom-in' : ''}`}
    />
  )

  // une image plus haute que l'emplacement se cale sur sa hauteur
  const fitHeight = reserveSlot && ratio < DEFAULT_RATIO

  const cover = (
    <div
      className={`relative overflow-hidden rounded-[2px] bg-cover shadow-[0_1px_2px_rgba(0,0,0,.18),0_12px_24px_-14px_rgba(0,0,0,.45)] ${
        fitHeight ? 'h-full' : 'w-full'
      } ${selected ? `outline-2 outline-offset-[3px] ${STATUS_OUTLINE_CLASS[book.status]}` : ''}`}
      style={{ aspectRatio: ratio }}
    >
      {!image ? (
        <BookCoverPlaceholder title={book.title} author={book.author} volume={volume} />
      ) : onZoom ? (
        <button
          type="button"
          onClick={onZoom}
          aria-label="Agrandir la couverture"
          className="block w-full h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
        >
          {image}
        </button>
      ) : (
        image
      )}
      {!hideSign && <StatusSign status={book.status} />}
      {children}
    </div>
  )

  if (!reserveSlot) return <div className={className}>{cover}</div>

  return (
    <div className={`relative aspect-[2/3] ${className}`}>
      <div className="absolute inset-0 flex items-end justify-center">{cover}</div>
    </div>
  )
}

// Un signe par état, reconnaissable à sa forme autant qu'à sa couleur : tampon
// (Lu), signet (En cours), onglet (PAL), ruban d'angle (Wishlist). Les fonds
// sont fixes, comme la couverture : ils ne suivent pas le thème.
function StatusSign({ status }) {
  const label = STATUS_LABELS[status]
  const common = { role: 'img', 'aria-label': label }

  if (status === 'read') {
    return (
      <span
        {...common}
        className="pointer-events-none absolute right-1.5 bottom-7 z-10 w-10 h-10 -rotate-12 rounded-full border-2 border-read bg-[#fbf7ed] p-0.5 shadow"
      >
        <span className="flex w-full h-full items-center justify-center rounded-full border border-read font-serif text-[17px] font-medium italic leading-none text-read">
          {label}
        </span>
      </span>
    )
  }

  if (status === 'reading') {
    return (
      <span
        {...common}
        className="pointer-events-none absolute top-0 right-2 z-10 w-[13px] h-[62px]"
        style={{
          background:
            'linear-gradient(90deg, #6e400b 0, var(--color-reading) 18%, #b5761f 50%, var(--color-reading) 82%, #6e400b 100%)',
          clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 88%, 0 100%)',
        }}
      />
    )
  }

  if (status === 'to-read') {
    return (
      <span
        {...common}
        className="pointer-events-none absolute top-0 left-2.5 z-10 flex w-9 h-[17px] items-center justify-center rounded-b-[3px] border border-t-[3px] border-toread bg-[#fbf7ed] font-mono text-[9px] font-bold leading-none tracking-widest text-toread shadow"
      >
        {label}
      </span>
    )
  }

  if (status === 'wishlist') {
    return (
      <span
        {...common}
        className="pointer-events-none absolute top-0 left-0 z-10 w-16 h-16 overflow-hidden"
      >
        <span className="absolute left-[-48px] top-[13px] flex w-[140px] h-[18px] -rotate-45 items-center justify-center bg-wishlist-fill text-white shadow-md">
          <span className="absolute inset-x-0 inset-y-0.5 border-y border-dashed border-white/55" />
          <span className="font-serif text-[11px] italic leading-none">{label}</span>
        </span>
      </span>
    )
  }

  return null
}
