import { toDateKey } from '../../lib/dates'
import { plural } from './format'

const DAY_FMT = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})
const MONTH_FMT = new Intl.DateTimeFormat('fr-FR', { month: 'short' })

const LEVELS = ['bg-ink/5', 'bg-accent/45', 'bg-accent/75', 'bg-accent']

// Une case par jour de la fenêtre, colonnes par semaine (lundi en haut), plus
// foncée quand plusieurs lectures étaient en cours. Tient dans son bloc, sans
// défilement.
export default function ReadingCalendar({ days, window }) {
  const offset = (window.start.getDay() + 6) % 7
  const today = new Date()
  const cells = []
  const months = []
  const cursor = new Date(window.start)

  while (cursor <= window.end) {
    const week = Math.floor((offset + cells.length) / 7)
    const previous = months[months.length - 1]
    if (cursor.getMonth() !== previous?.month) {
      months.push({ month: cursor.getMonth(), week, label: MONTH_FMT.format(cursor) })
    }
    cells.push({ date: new Date(cursor), week, count: days.get(toDateKey(cursor)) ?? 0 })
    cursor.setDate(cursor.getDate() + 1)
  }

  const weeks = Math.floor((offset + cells.length - 1) / 7) + 1
  const columns = { gridTemplateColumns: `repeat(${weeks}, minmax(0, 16px))` }

  return (
    <div className="flex flex-1 flex-col justify-center gap-2">
      <div aria-hidden="true" className="grid justify-center gap-0.5" style={columns}>
        {months
          // un mois entamé sur une seule colonne chevaucherait le suivant
          .filter((m, i) => !months[i + 1] || months[i + 1].week - m.week > 2)
          .map((m) => (
            <span
              key={`${m.week}-${m.label}`}
              className="row-start-1 whitespace-nowrap text-[10px] text-ink/70"
              style={{ gridColumnStart: m.week + 1 }}
            >
              {m.label}
            </span>
          ))}
      </div>
      <div
        role="img"
        aria-label={`Calendrier de lecture : ${plural(days.size, 'jour')} de lecture`}
        className="grid grid-flow-col grid-rows-[repeat(7,auto)] justify-center gap-0.5"
        style={columns}
      >
        {Array.from({ length: offset }, (_, i) => (
          <span key={`vide-${i}`} />
        ))}
        {cells.map((cell) => (
          <span
            key={cell.date.getTime()}
            data-tip={
              cell.date > today
                ? undefined
                : `${DAY_FMT.format(cell.date)} : ${
                    cell.count ? `${plural(cell.count, 'lecture')} en cours` : 'aucune lecture'
                  }`
            }
            className={`cell-in aspect-square rounded-[2px] hover:outline hover:outline-2 hover:outline-ink ${LEVELS[Math.min(3, cell.count)]}`}
            style={{ animationDelay: `${cell.week * 12}ms` }}
          />
        ))}
      </div>
    </div>
  )
}
