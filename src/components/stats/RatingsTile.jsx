import { useMounted } from '../../hooks/useAnimatedValues'
import Tile, { Kicker } from './Tile'
import CountUp from './CountUp'
import { formatNumber, plural } from './format'

function detailText(group) {
  return group.detail
    .map((d) => `${d.value ? `${formatNumber(d.value, 1)} ★` : 'Non noté'} : ${plural(d.count, 'livre')}`)
    .join('\n')
}

export default function RatingsTile({ groups, average, selected, onSelect }) {
  const mounted = useMounted()
  const max = Math.max(1, ...groups.map((g) => g.count))
  return (
    <Tile order={5} className="bg-tile-notes md:col-span-3 xl:col-span-3">
      <div className="flex items-center justify-between gap-2">
        <Kicker className="text-ring-reading">Mes notes</Kicker>
        <p className="text-3xl font-semibold tabular-nums">
          {average == null ? '—' : <CountUp value={average} digits={1} />} ★
        </p>
      </div>
      <ul className="flex flex-col gap-1">
        {groups.map((group, i) => (
          <li key={group.label}>
            <button
              type="button"
              onClick={() => onSelect(i)}
              aria-pressed={selected === i}
              data-tip={detailText(group)}
              className={`grid w-full grid-cols-[84px_1fr_32px] items-center gap-2.5 rounded-lg px-1.5 py-0.5 text-left text-[13px] hover:bg-ring-reading/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                selected != null && selected !== i ? 'opacity-45' : ''
              }`}
            >
              <span>{group.label}</span>
              <span className="h-2 rounded-full bg-ring-reading/15">
                <span
                  className="block h-2 rounded-full bg-ring-reading motion-safe:transition-[width] motion-safe:duration-700"
                  style={{ width: mounted ? `${(group.count / max) * 100}%` : 0 }}
                />
              </span>
              <b className="text-right tabular-nums">{group.count}</b>
            </button>
          </li>
        ))}
      </ul>
      <p className="text-xs text-ink/70">Clique une note pour filtrer.</p>
    </Tile>
  )
}
