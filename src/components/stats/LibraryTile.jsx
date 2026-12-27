import { useMounted } from '../../hooks/useAnimatedValues'
import { BOOK_TYPES } from '../../lib/bookTypes'
import { STATUS_LABELS } from '../../lib/statusLabels'
import Tile, { Kicker } from './Tile'
import { formatNumber, plural } from './format'

// La bibliothèque entière (hors wishlist) : elle ne suit ni la période ni les
// filtres.
export default function LibraryTile({ totals, counts }) {
  const mounted = useMounted()
  const statuses = [
    { key: 'read', value: totals.readCount, fill: 'bg-read', text: 'text-library' },
    { key: 'reading', value: totals.readingCount, fill: 'bg-reading', text: 'text-ring-reading' },
    { key: 'to-read', value: totals.toReadCount, fill: 'bg-toread', text: 'text-ring-toread' },
  ]
  const total = statuses.reduce((sum, s) => sum + s.value, 0)
  const max = Math.max(1, ...Object.values(counts))

  return (
    <Tile order={6} className="bg-card md:col-span-3 xl:col-span-4">
      <div className="flex items-center justify-between gap-2">
        <Kicker>{'Ma bibliothèque'}</Kicker>
        <p className="text-3xl font-semibold tabular-nums">{formatNumber(total)}</p>
      </div>

      <div
        role="img"
        aria-label={statuses.map((s) => `${s.value} ${STATUS_LABELS[s.key]}`).join(', ')}
        className="flex h-3.5 gap-0.5 overflow-hidden rounded-full bg-ink/5"
      >
        {statuses
          .filter((s) => s.value > 0)
          .map((s) => (
            <span
              key={s.key}
              data-tip={`${STATUS_LABELS[s.key]} : ${s.value}`}
              className={`min-w-1.5 motion-safe:transition-[width] motion-safe:duration-1000 ${s.fill}`}
              style={{ width: mounted ? `${(s.value / total) * 100}%` : 0 }}
            />
          ))}
      </div>
      <ul className="flex flex-wrap justify-between gap-x-3 text-[13px]">
        {statuses.map((s) => (
          <li key={s.key}>
            <b className={s.text}>{s.value}</b> {STATUS_LABELS[s.key]}
          </li>
        ))}
      </ul>

      <ul className="flex flex-col gap-1.5">
        {Object.entries(BOOK_TYPES).map(([key, label]) => (
          <li
            key={key}
            data-tip={`${label} : ${counts[key]} sur ${total}`}
            className="grid grid-cols-[64px_1fr_32px] items-center gap-2.5 text-[13px]"
          >
            <span>{label}</span>
            <span className="h-2">
              <span
                className="block h-2 rounded-full bg-accent motion-safe:transition-[width] motion-safe:duration-700"
                style={{ width: mounted ? `${(counts[key] / max) * 100}%` : 0 }}
              />
            </span>
            <b className="text-right tabular-nums">{counts[key]}</b>
          </li>
        ))}
      </ul>

      <p className="text-[13px] text-ink/70">
        {plural(totals.wishlistCount, 'envie')} en wishlist,{' '}
        {totals.totalSpent.toLocaleString('fr-FR', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}{' '}
        € dépensés
      </p>
    </Tile>
  )
}
