import { useLayoutEffect, useRef } from 'react'
import { STATUS_BADGE_CLASS, STATUS_LABELS } from '../lib/statusLabels'
import { buildShelf } from '../lib/tomeSlots'
import { chipLabel, volumeLabel } from '../lib/volumeLabel'
import BookCover from './BookCover'

const MISSING = 'shrink-0 h-52 flex justify-center rounded-t-sm border border-b-0 border-dashed border-ink/30 pt-3 font-serif text-sm text-ink/70'

// L'étagère en tête de fiche : le livre ouvert de face, les autres tomes de la
// série par la tranche (à la couleur de leur état), les tomes manquants en
// pointillés. Au-delà de la largeur, la rangée défile, centrée sur le livre.
export default function BookShelf({ book, slots, volume, onSelect, onZoom }) {
  const items = buildShelf(slots, book)
  const scrollRef = useRef(null)

  // scrollLeft plutôt que scrollIntoView, qui ferait aussi défiler la page
  useLayoutEffect(() => {
    const row = scrollRef.current
    const current = row?.querySelector('[data-current]')
    if (current) row.scrollLeft = current.offsetLeft - (row.clientWidth - current.offsetWidth) / 2
  }, [book.id, items.length])

  return (
    <div className="bg-ink/[.04] px-4 pb-6 pt-4">
      <div
        ref={scrollRef}
        className="relative overflow-x-auto px-2 pt-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div
          role="group"
          aria-label={slots.length > 0 ? 'Tomes de la série' : undefined}
          className="flex w-max min-w-full min-h-60 items-end justify-center gap-2"
        >
          {items.map((item, position) => {
            if (item.type === 'current') {
              return (
                <div key="current" data-current className="shrink-0">
                  <BookCover
                    book={book}
                    volume={volume}
                    onZoom={onZoom}
                    reserveSlot={false}
                    className="w-40"
                  />
                </div>
              )
            }
            if (item.type === 'ellipsis') {
              const label = `Tomes ${item.from} à ${item.to} non possédés`
              return (
                <span
                  key={item.key}
                  role="img"
                  aria-label={label}
                  title={label}
                  className="shrink-0 flex h-52 w-6 items-center justify-center text-ink/70"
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
                type="button"
                onClick={() => onSelect(item)}
                aria-label={label}
                title={label}
                className={`shrink-0 flex h-52 w-11 flex-col items-center justify-between gap-2 rounded-t-sm py-3 transition-transform hover:-translate-y-1 motion-reduce:transform-none focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white ${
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
          })}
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
