import { useMounted } from '../../hooks/useAnimatedValues'
import Tile from './Tile'
import SegmentedControl from './SegmentedControl'
import ReadingCalendar from './ReadingCalendar'
import { plural } from './format'

const MODES = [
  { key: 'bars', label: 'Par mois' },
  { key: 'days', label: 'Par jour' },
]

function Bars({ buckets, selected, onSelect }) {
  const mounted = useMounted()
  const max = Math.max(1, ...buckets.map((b) => b.count))
  return (
    <div className="flex min-h-[180px] flex-1 flex-col">
      <div className="flex min-h-0 flex-1 gap-1 border-b border-ink/20 sm:gap-2">
        {buckets.map((bucket) => {
          const active = selected === bucket.key
          const label = `${bucket.fullLabel} : ${plural(bucket.count, 'livre')}`
          return (
            <button
              key={bucket.key}
              type="button"
              onClick={() => onSelect(bucket.key)}
              aria-pressed={active}
              aria-label={label}
              data-tip={label}
              className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1 rounded-t-lg hover:bg-accent/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <span className="text-xs font-semibold sm:text-[13px]">{bucket.count || ''}</span>
              <span
                className={`block w-full max-w-[38px] rounded-t motion-safe:transition-[height,background-color] motion-safe:duration-700 ${
                  selected && !active ? 'bg-accent/30' : 'bg-accent'
                }`}
                style={{
                  height: mounted ? `calc((100% - 24px) * ${bucket.count / max})` : 0,
                }}
              />
            </button>
          )
        })}
      </div>
      <div aria-hidden="true" className="mt-1.5 flex gap-1 sm:gap-2">
        {buckets.map((bucket) => (
          <span
            key={bucket.key}
            className="min-w-0 flex-1 overflow-hidden text-center text-[10px] text-ink/70 sm:text-xs"
          >
            {bucket.shortLabel}
          </span>
        ))}
      </div>
    </div>
  )
}

export default function ActivityTile({
  buckets,
  byYear,
  selected,
  onSelect,
  mode,
  onModeChange,
  days,
  calendarRange,
}) {
  const title = mode === 'days' ? 'Jour par jour' : byYear ? 'Année par année' : 'Mois par mois'
  return (
    <Tile order={4} className="min-h-[320px] bg-card md:col-span-6 xl:col-span-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-xl">{title}</h2>
        <SegmentedControl
          options={MODES}
          value={mode}
          onChange={onModeChange}
          ariaLabel="Affichage de l'activité"
          tone="accent"
          small
        />
      </div>
      {mode === 'days' ? (
        <ReadingCalendar days={days} window={calendarRange} />
      ) : (
        <Bars buckets={buckets} selected={selected} onSelect={onSelect} />
      )}
      <p className="text-xs text-ink/70">
        {mode === 'days'
          ? 'Une case par jour. Plus elle est foncée, plus tu avais de lectures en cours.'
          : `Clique une colonne pour ne voir que ${byYear ? 'cette année' : 'ce mois'}.`}
      </p>
    </Tile>
  )
}
