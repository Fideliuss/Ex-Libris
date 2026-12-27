import Tile, { Kicker } from './Tile'
import CountUp from './CountUp'
import { formatNumber, plural } from './format'

const TYPE_WORDS = { book: 'livre', manga: 'manga', bd: 'BD', comics: 'comics' }

// « 1 manga », « 3 mangas » ; BD et comics ne changent pas.
function typeLabel(type, count) {
  const word = TYPE_WORDS[type]
  return type === 'book' || type === 'manga' ? plural(count, word) : `${count} ${word}`
}

const figureClass = 'whitespace-nowrap text-5xl font-semibold leading-none tabular-nums'

export function BooksTile({ count, counts, selected, onSelect }) {
  return (
    <Tile order={1} className="bg-tile-cream md:col-span-3 xl:col-span-3">
      <Kicker className="text-ring-reading">Livres lus</Kicker>
      <p className="text-[96px] font-semibold leading-[0.85] tracking-tight tabular-nums xl:text-[112px]">
        <CountUp value={count} />
      </p>
      <div className="flex flex-wrap gap-1">
        {Object.keys(TYPE_WORDS)
          .filter((type) => counts[type] > 0 || selected === type)
          .map((type) => (
            <button
              key={type}
              type="button"
              aria-pressed={selected === type}
              onClick={() => onSelect(type)}
              className="rounded-full border border-ink/15 px-2.5 py-1 text-[13px] hover:border-ink/50 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper focus:outline-none focus-visible:ring-2 focus-visible:ring-accent motion-safe:transition-transform motion-safe:hover:-translate-y-0.5"
            >
              {typeLabel(type, counts[type])}
            </button>
          ))}
      </div>
    </Tile>
  )
}

export function PagesTile({ pages, count }) {
  return (
    <Tile order={2} className="bg-read text-white md:col-span-3 xl:col-span-2">
      <Kicker className="text-white/80">Pages</Kicker>
      <p className={figureClass}>
        <CountUp value={pages} />
      </p>
      <p className="text-[13px] text-white/80">
        {count ? `${formatNumber(Math.round(pages / count))} par livre` : 'Aucune lecture'}
      </p>
    </Tile>
  )
}

export function PaceTile({ pace }) {
  const { avgDays, fastest, slowest, perMonth } = pace
  return (
    <Tile order={3} className="bg-toread text-white md:col-span-3 xl:col-span-3">
      <Kicker className="text-white/80">Rythme</Kicker>
      <p className={figureClass}>
        {avgDays == null ? '—' : <CountUp value={Math.round(avgDays)} />}{' '}
        <span className="text-base font-medium">jours par livre</span>
      </p>
      <div className="text-[13px] text-white/80">
        <p>{formatNumber(perMonth, 1)} livres par mois en moyenne.</p>
        {fastest && (
          <p>
            Éclair : {fastest.book.title}, {plural(fastest.days, 'jour')}.
          </p>
        )}
        {slowest && slowest !== fastest && (
          <p>
            Marathon : {slowest.book.title}, {plural(slowest.days, 'jour')}.
          </p>
        )}
      </div>
    </Tile>
  )
}
