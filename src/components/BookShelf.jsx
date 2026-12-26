import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { playShelfArrival, shelfArrival } from '../lib/shelfMotion'
import { STATUS_BADGE_CLASS, STATUS_LABELS } from '../lib/statusLabels'
import { buildShelf } from '../lib/tomeSlots'
import { chipLabel, volumeLabel } from '../lib/volumeLabel'
import BookCover from './BookCover'
import { ChevronIcon } from './Icons'

const SCROLL_BUTTON =
  'absolute top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-ink/10 bg-surface text-ink/80 shadow-md hover:text-accent disabled:opacity-0 disabled:pointer-events-none focus:outline-none focus-visible:ring-2 focus-visible:ring-accent'

// moitié de la rangée, moins la demi-couverture et l'espace qui la sépare
const SIDE =
  'flex items-end gap-2 min-w-[calc(50cqw-5.5rem)] lg:min-w-[calc(50cqw-6.5rem)]'

const MISSING = 'shrink-0 h-52 lg:h-60 lg:w-12 flex justify-center rounded-t-sm border border-b-0 border-dashed border-ink/30 pt-3 font-serif text-sm text-ink/70'

// L'étagère en tête de fiche : le livre ouvert de face, les autres tomes de la
// série par la tranche (à la couleur de leur état), les tomes manquants en
// pointillés. Le livre ouvert est toujours au milieu, même en bout de série ;
// au-delà de la largeur, la rangée défile (flèches, molette, doigt).
export default function BookShelf({ book, slots, volume, onSelect, onZoom }) {
  const items = buildShelf(slots, book)
  const scrollRef = useRef(null)

  // scrollLeft plutôt que scrollIntoView, qui ferait aussi défiler la page
  useLayoutEffect(() => {
    const row = scrollRef.current
    const current = row?.querySelector('[data-current]')
    if (current) row.scrollLeft = current.offsetLeft - (row.clientWidth - current.offsetWidth) / 2
  }, [book.id, items.length])

  // Venu d'un autre tome de l'étagère : ce livre en sort, l'autre s'y range.
  // Venu d'ailleurs : un simple fondu. Après le centrage ci-dessus.
  const [fade] = useState(() => !shelfArrival(book.id))
  useLayoutEffect(() => playShelfArrival(scrollRef.current, book.id), [book.id])

  // de quel côté il reste des tomes hors champ
  const [hidden, setHidden] = useState({ before: false, after: false })
  const measure = useCallback(() => {
    const row = scrollRef.current
    if (!row) return
    const before = row.scrollLeft > 1
    const after = row.scrollLeft < row.scrollWidth - row.clientWidth - 1
    setHidden((h) => (h.before === before && h.after === after ? h : { before, after }))
  }, [])

  // la largeur change avec la fenêtre, la rangée avec la série et la couverture
  useEffect(() => {
    const row = scrollRef.current
    const observer = new ResizeObserver(measure)
    observer.observe(row)
    observer.observe(row.firstElementChild)
    return () => observer.disconnect()
  }, [measure])

  // La molette fait défiler la rangée. Au bout, elle reprend son rôle et fait
  // défiler la fiche. Écouteur posé à la main : React les pose en « passive ».
  useEffect(() => {
    const row = scrollRef.current
    function handleWheel(e) {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return
      const end = row.scrollWidth - row.clientWidth
      if (e.deltaY < 0 ? row.scrollLeft <= 0 : row.scrollLeft >= end - 1) return
      e.preventDefault()
      // certaines souris comptent en lignes plutôt qu'en pixels
      row.scrollLeft += e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY
    }
    row.addEventListener('wheel', handleWheel, { passive: false })
    return () => row.removeEventListener('wheel', handleWheel)
  }, [])

  function scrollByPage(direction) {
    const row = scrollRef.current
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    row.scrollBy({ left: direction * row.clientWidth * 0.8, behavior: still ? 'auto' : 'smooth' })
  }

  const middle = items.findIndex((item) => item.type === 'current')

  function renderItem(item, position) {
    if (item.type === 'ellipsis') {
      const label = `Tomes ${item.from} à ${item.to} non possédés`
      return (
        <span
          key={item.key}
          data-shelf={item.key}
          role="img"
          aria-label={label}
          title={label}
          className="shrink-0 flex h-52 lg:h-60 w-6 items-center justify-center text-ink/70"
        >
          ···
        </span>
      )
    }
    if (item.type === 'gap') {
      const label = `Tome ${item.index} non possédé`
      return (
        <span
          key={`gap-${item.index}`}
          data-shelf={`gap-${item.index}`}
          role="img"
          aria-label={label}
          title={label}
          className={`w-11 ${MISSING}`}
        >
          {item.index}
        </span>
      )
    }
    const offSeries = item.type === 'offSeries'
    const name = offSeries
      ? volumeLabel({ is_off_series: true, series_index: item.index })
      : `Tome ${item.index}`
    const label = `${name} (${STATUS_LABELS[item.status] ?? item.status})`
    // un espace avant le premier hors-série, pour le distinguer des tomes
    const firstOffSeries =
      offSeries && position > 0 && items[position - 1].type !== 'offSeries'
    return (
      <button
        key={item.id}
        data-shelf={item.id}
        type="button"
        onClick={() => onSelect(item)}
        aria-label={label}
        title={label}
        className={`shrink-0 flex h-52 w-11 lg:h-60 lg:w-12 flex-col items-center justify-between gap-2 rounded-t-sm py-3 transition-transform hover:-translate-y-1 motion-reduce:transform-none focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white ${
          STATUS_BADGE_CLASS[item.status] ?? 'bg-ink/70 text-paper'
        } ${firstOffSeries ? 'ml-4' : ''}`}
      >
        <span className="font-serif text-sm">{chipLabel(item)}</span>
        <span className="min-h-0 flex-1 rotate-180 overflow-hidden text-ellipsis whitespace-nowrap text-center text-[11px] uppercase tracking-widest [writing-mode:vertical-rl]">
          {book.series}
        </span>
        <span aria-hidden="true" className="h-px w-5 bg-current" />
      </button>
    )
  }

  return (
    <div className={`bg-ink/[.04] px-4 pb-6 pt-4 ${fade ? 'fade-in' : ''}`}>
      <div className="relative">
        {(hidden.before || hidden.after) && (
          <>
            <button
              type="button"
              onClick={() => scrollByPage(-1)}
              disabled={!hidden.before}
              aria-label="Voir les tomes précédents"
              className={`left-0 ${SCROLL_BUTTON}`}
            >
              <span className="rotate-90">
                <ChevronIcon />
              </span>
            </button>
            <button
              type="button"
              onClick={() => scrollByPage(1)}
              disabled={!hidden.after}
              aria-label="Voir les tomes suivants"
              className={`right-0 ${SCROLL_BUTTON}`}
            >
              <span className="-rotate-90">
                <ChevronIcon />
              </span>
            </button>
          </>
        )}
        <div
          ref={scrollRef}
          data-shelf-row
          onScroll={measure}
          className="relative overflow-x-auto px-2 pt-3 [container-type:inline-size] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <div
            role="group"
            aria-label={slots.length > 0 ? 'Tomes de la série' : undefined}
            className="flex w-max min-h-60 lg:min-h-72 items-end gap-2"
          >
            <div className={`justify-end ${SIDE}`}>
              {items.slice(0, middle).map(renderItem)}
            </div>
            <div data-current data-shelf={book.id} className="shrink-0">
              <BookCover
                book={book}
                volume={volume}
                onZoom={onZoom}
                reserveSlot={false}
                className="w-40 lg:w-48"
              />
            </div>
            <div className={SIDE}>
              {items.slice(middle + 1).map((item, i) => renderItem(item, middle + 1 + i))}
            </div>
          </div>
        </div>
      </div>
      {/* la planche et ses deux équerres */}
      <div aria-hidden="true" className="mx-4">
        <div className="h-2.5 rounded-sm bg-accent" />
        <div className="flex justify-between px-8">
          <span className="h-3 w-3 bg-accent [clip-path:polygon(0_0,100%_0,0_100%)]" />
          <span className="h-3 w-3 bg-accent [clip-path:polygon(0_0,100%_0,100%_100%)]" />
        </div>
      </div>
    </div>
  )
}
