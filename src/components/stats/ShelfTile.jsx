import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useDrawerLink } from '../../hooks/useOpenBookId'
import { SERIES_DRIVEN_TYPES } from '../../lib/bookTypes'
import { parseDateOnly } from '../../lib/dates'
import BookCover from '../BookCover'
import Tile, { Kicker } from './Tile'
import { formatNumber, plural } from './format'

const DATE_FMT = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' })
const DATE_YEAR_FMT = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

const arrowClass =
  'h-8 w-8 rounded-full border border-white/35 hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white'

function readingDuration(book) {
  if (!book.date_started) return null
  const days = Math.round(
    (parseDateOnly(book.date_finished) - parseDateOnly(book.date_started)) / 86400000,
  )
  return days < 0 ? null : Math.max(1, days)
}

// Une couverture de l'étagère. Un clic la retourne : note, pages, durée et lien
// vers la fiche. La face cachée est neutralisée pour le clavier.
function ShelfBook({ book, order, drawerLink }) {
  const [flipped, setFlipped] = useState(false)
  const finished = parseDateOnly(book.date_finished)
  const days = readingDuration(book)
  const volume =
    SERIES_DRIVEN_TYPES.includes(book.type) && book.series && !book.is_off_series
      ? book.series_index
      : null

  return (
    <li
      className="shelf-in w-24 shrink-0 snap-start"
      style={{ animationDelay: `${Math.min(order, 12) * 45}ms` }}
    >
      <div className="[perspective:900px]">
        <div className={`flip-card relative ${flipped ? 'is-flipped' : ''}`}>
          <button
            type="button"
            onClick={() => setFlipped(true)}
            inert={flipped}
            aria-label={`${book.title} : retourner la couverture`}
            data-tip={book.title}
            className="flip-face block w-full text-left text-[#17181a] focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <BookCover book={book} volume={volume} hideSign />
          </button>
          <div
            inert={!flipped}
            className="flip-face flip-back absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-[2px] bg-cover p-1.5 text-center text-[11px] text-ink-on-cover"
          >
            <b className="text-base">
              {book.rating ? `${formatNumber(book.rating, 1)} ★` : 'Non noté'}
            </b>
            {book.page_count > 0 && <span>{plural(book.page_count, 'page')}</span>}
            {days != null && <span>{plural(days, 'jour')}</span>}
            <Link
              to={`/books/${book.id}`}
              {...drawerLink}
              className="mt-1 font-semibold underline underline-offset-2"
            >
              Voir la fiche
            </Link>
            <button
              type="button"
              onClick={() => setFlipped(false)}
              className="underline underline-offset-2"
            >
              Retourner
            </button>
          </div>
        </div>
      </div>
      <p className="mt-2 text-center text-xs text-white/70">
        {(finished.getFullYear() === new Date().getFullYear() ? DATE_FMT : DATE_YEAR_FMT).format(
          finished,
        )}
      </p>
    </li>
  )
}

export default function ShelfTile({ books }) {
  const shelf = useRef(null)
  const drawerLink = useDrawerLink()
  const sorted = [...books].sort((a, b) => b.date_finished.localeCompare(a.date_finished))
  // en changeant de sélection, l'étagère repart du début et rejoue son entrée
  const shelfKey = `${sorted.length}-${sorted[0]?.id}-${sorted.at(-1)?.id}`
  const scroll = (direction) =>
    shelf.current?.scrollBy({ left: direction * 368, behavior: 'smooth' })

  return (
    <Tile order={7} className="bg-tile-night text-white md:col-span-6 xl:col-span-8">
      <div className="flex items-center justify-between gap-2">
        <Kicker className="text-white/80">
          Derniers terminés{sorted.length > 0 && ` (${sorted.length})`}
        </Kicker>
        <div className="flex gap-2">
          <button type="button" onClick={() => scroll(-1)} className={arrowClass} aria-label="Couvertures précédentes">
            ‹
          </button>
          <button type="button" onClick={() => scroll(1)} className={arrowClass} aria-label="Couvertures suivantes">
            ›
          </button>
        </div>
      </div>
      {sorted.length === 0 ? (
        <p className="py-10 text-sm text-white/70">Aucun livre fini avec cette sélection.</p>
      ) : (
        <ul
          key={shelfKey}
          ref={shelf}
          className="no-scrollbar flex snap-x gap-4 overflow-x-auto px-0.5 pb-0.5 pt-3"
        >
          {sorted.map((book, i) => (
            <ShelfBook key={book.id} book={book} order={i} drawerLink={drawerLink} />
          ))}
        </ul>
      )}
    </Tile>
  )
}
