import { useState } from 'react'
import { useGoalSave } from '../../hooks/useGoalSave'
import { useMounted } from '../../hooks/useAnimatedValues'
import { DEFAULT_GOAL } from '../../lib/readingGoals'
import Tile, { Kicker } from './Tile'
import CountUp from './CountUp'
import { formatNumber } from './format'

const RADIUS = 112
const LENGTH = 2 * Math.PI * RADIUS

const linkClass =
  'rounded-sm text-xs text-white underline underline-offset-2 hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-60'

// Objectif de l'année : anneau de progression, saisie, années passées. Le fond
// est fixe dans les deux thèmes, le texte y reste blanc.
export default function GoalTile({
  isMine,
  year,
  score,
  breakdown,
  pastYears,
  readingGoals,
  historyOpen,
  onToggleHistory,
  className = '',
}) {
  const { goals, error: loadError, setGoal } = readingGoals
  // Pas de ligne pour l'année en cours : objectif par défaut.
  const goal = goals ? (goals.find((g) => g.year === year)?.goal ?? DEFAULT_GOAL) : null
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const { saving, saveError, setSaveError, save } = useGoalSave()
  const mounted = useMounted()

  // les mangas comptent pour 1/3 : on arrondit avant de comparer
  const points = Math.round(score * 100) / 100
  const left = goal == null ? null : Math.round((goal - points) * 100) / 100
  const done = left != null && left <= 0
  const ratio = goal ? Math.min(1, points / goal) : 0

  function startEditing() {
    setDraft(String(goal ?? DEFAULT_GOAL))
    setEditing(true)
    setSaveError(null)
  }

  async function submit(e) {
    e.preventDefault()
    const value = await save(year, draft)
    if (value != null) {
      setGoal(year, value)
      setEditing(false)
    }
  }

  return (
    <Tile
      order={0}
      className={`text-white transition-colors duration-700 ${done ? 'bg-read' : 'bg-tile-accent'} ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Kicker className="text-white/80">Objectif {year}</Kicker>
        {isMine && goal != null && !editing && (
          <button type="button" onClick={startEditing} className={linkClass}>
            Modifier
          </button>
        )}
      </div>

      {editing && (
        <form onSubmit={submit} className="flex flex-wrap items-center gap-3">
          <input
            type="number"
            min="1"
            step="0.5"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            autoFocus
            aria-label="Objectif en points"
            className="w-24 rounded-md border border-white/40 bg-white px-2 py-1 text-sm text-[#17181a] focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          />
          <button type="submit" disabled={saving} className={linkClass}>
            {saving ? 'Enregistrement…' : 'Valider'}
          </button>
          <button type="button" onClick={() => setEditing(false)} className={linkClass}>
            Annuler
          </button>
        </form>
      )}
      {(loadError || saveError) && (
        <p role="alert" className="rounded-md bg-white px-2 py-1 text-xs text-[#a2372e]">
          {loadError || saveError}
        </p>
      )}

      <div className="relative aspect-square w-full max-w-[250px] self-center">
        <svg viewBox="0 0 250 250" className="h-full w-full -rotate-90" aria-hidden="true">
          <circle
            cx="125"
            cy="125"
            r={RADIUS}
            fill="none"
            strokeWidth="26"
            className="stroke-white/20"
          />
          <circle
            cx="125"
            cy="125"
            r={RADIUS}
            fill="none"
            strokeWidth="26"
            strokeLinecap="round"
            strokeDasharray={LENGTH}
            strokeDashoffset={LENGTH * (1 - (mounted ? ratio : 0))}
            className="stroke-cover motion-safe:transition-[stroke-dashoffset] motion-safe:duration-[1300ms]"
            style={{ opacity: ratio ? 1 : 0 }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <p className="text-6xl font-semibold leading-none tabular-nums">
            <CountUp value={points} digits={2} />
          </p>
          <p className="mt-1 text-sm text-white/80">
            {goal == null ? 'points' : `sur ${formatNumber(goal, 1)} points`}
          </p>
        </div>
      </div>

      <p aria-live="polite" className="text-center font-serif text-2xl">
        {goal == null
          ? loadError
            ? ''
            : 'Chargement…'
          : done
            ? 'Objectif atteint, bravo.'
            : `Plus que ${formatNumber(left, 2)} point${left >= 2 ? 's' : ''}.`}
      </p>

      <div className="space-y-1.5 text-center text-xs text-white/80">
        {breakdown.length > 0 && (
          <ul className="flex flex-wrap justify-center gap-x-3">
            {breakdown.map((entry) => (
              <li key={entry.key}>
                {entry.label} : {formatNumber(entry.points, 2)} pt
                {entry.points >= 2 ? 's' : ''}
              </li>
            ))}
          </ul>
        )}
        <p>Livre 1 pt, BD et comics 0,5, manga 1/3</p>
      </div>

      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-white/25 pt-3 text-[13px] text-white/80">
        {pastYears.map((past) => (
          <span key={past.year}>
            {past.year} :{' '}
            <b className="text-white">
              {formatNumber(past.score, 2)} / {formatNumber(past.goal, 1)}
            </b>
          </span>
        ))}
        <button
          type="button"
          onClick={onToggleHistory}
          aria-expanded={historyOpen}
          className={`ml-auto ${linkClass}`}
        >
          {historyOpen ? "Masquer l'historique" : 'Historique'}
        </button>
      </div>
    </Tile>
  )
}
