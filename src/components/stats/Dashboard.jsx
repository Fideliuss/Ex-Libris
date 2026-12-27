import { useMemo, useState } from 'react'
import { bookPoints } from '../../lib/points'
import {
  applyFilters,
  averageRating,
  booksFinishedInPeriod,
  breakdownForYear,
  bucketRange,
  calendarWindow,
  chartBuckets,
  computePaceStats,
  computePeriodRange,
  isGroupedByYear,
  RATING_GROUPS,
  ratingSummary,
  readingDays,
  scoreForYear,
  statusTotals,
  typeCounts,
} from '../../lib/stats'
import { BOOK_TYPES } from '../../lib/bookTypes'
import GoalTile from './GoalTile'
import GoalHistorySection from './GoalHistorySection'
import { BooksTile, PaceTile, PagesTile } from './FigureTiles'
import ActivityTile from './ActivityTile'
import RatingsTile from './RatingsTile'
import LibraryTile from './LibraryTile'
import ShelfTile from './ShelfTile'
import SegmentedControl from './SegmentedControl'
import Rankings from './Rankings'
import DataTooltip from './DataTooltip'

const VIEWS = [
  { key: 'dashboard', label: 'Tableau de bord' },
  { key: 'rankings', label: 'Classements' },
]

const PERIODS = [
  { key: 'all', label: 'Tout' },
  { key: 'year', label: 'Cette année' },
  { key: 'rolling12', label: '12 derniers mois' },
  { key: 'custom', label: 'Personnalisé' },
]

const NO_FILTER = { bucket: null, type: null, rating: null }

const dateClass =
  'rounded-lg border border-ink/15 bg-surface px-2 py-1.5 text-[13px] text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent'

function bucketName(key) {
  const [year, month] = key.split('-').map(Number)
  if (month === undefined) return key
  const name = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(
    new Date(year, month, 1),
  )
  return name[0].toUpperCase() + name.slice(1)
}

export default function Dashboard({ books, isMine, readingGoals, refresh }) {
  const [view, setView] = useState('dashboard')
  const [period, setPeriod] = useState('year')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')
  const [filters, setFilters] = useState(NO_FILTER)
  const [mode, setMode] = useState('bars')
  const [historyOpen, setHistoryOpen] = useState(false)
  const now = new Date()
  const year = now.getFullYear()

  const periodRange = useMemo(
    () => computePeriodRange(period, customFrom, customTo, new Date()),
    [period, customFrom, customTo],
  )
  const finished = useMemo(
    () => booksFinishedInPeriod(books, periodRange),
    [books, periodRange],
  )
  const byYear = isGroupedByYear(period, periodRange)
  const selection = applyFilters(finished, filters, byYear)
  const buckets = chartBuckets(
    applyFilters(finished, filters, byYear, 'bucket'),
    periodRange,
    byYear,
  )
  const pace = computePaceStats(
    selection,
    filters.bucket ? bucketRange(filters.bucket, periodRange) : periodRange,
  )
  const calendarRange = calendarWindow(period, periodRange)

  const owned = useMemo(() => books.filter((b) => b.status !== 'wishlist'), [books])
  const totals = useMemo(() => statusTotals(books), [books])

  // l'objectif est annuel : ni la période ni les filtres ne le changent
  const pastYears = (readingGoals.goals ?? [])
    .filter((g) => g.year < year)
    .sort((a, b) => b.year - a.year)
    .slice(0, 2)
    .map((g) => ({
      ...g,
      score: books
        .filter((b) => b.date_finished?.startsWith(String(g.year)))
        .reduce((sum, b) => sum + bookPoints(b), 0),
    }))

  const toggle = (name, value) =>
    setFilters((f) => ({ ...f, [name]: f[name] === value ? null : value }))
  // une colonne choisie n'a plus de sens quand la période change
  const forgetBucket = () => setFilters((f) => ({ ...f, bucket: null }))

  const chips = [
    filters.bucket !== null && ['bucket', bucketName(filters.bucket)],
    filters.type !== null && ['type', BOOK_TYPES[filters.type]],
    filters.rating !== null && ['rating', `Note : ${RATING_GROUPS[filters.rating].label}`],
  ].filter(Boolean)

  return (
    <DataTooltip>
      <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-3">
        <h1 className="font-serif text-3xl font-semibold">Statistiques</h1>
        <SegmentedControl
          options={VIEWS}
          value={view}
          onChange={setView}
          ariaLabel="Section de statistiques"
        />
        <span className="grow" />
        {view === 'dashboard' && (
          <SegmentedControl
            options={PERIODS}
            value={period}
            onChange={(key) => {
              setPeriod(key)
              forgetBucket()
            }}
            ariaLabel="Période"
          />
        )}
      </div>

      {view === 'rankings' ? (
        <Rankings books={books} isMine={isMine} refresh={refresh} />
      ) : (
        <>
          {(period === 'custom' || chips.length > 0) && (
            <div className="mb-3 flex flex-wrap items-center gap-2">
              {period === 'custom' && (
                <div className="flex flex-wrap items-center gap-2 text-[13px] text-ink/70">
                  <label className="flex items-center gap-1.5">
                    Du
                    <input
                      type="date"
                      value={customFrom}
                      onChange={(e) => {
                        setCustomFrom(e.target.value)
                        forgetBucket()
                      }}
                      className={dateClass}
                    />
                  </label>
                  <label className="flex items-center gap-1.5">
                    au
                    <input
                      type="date"
                      value={customTo}
                      onChange={(e) => {
                        setCustomTo(e.target.value)
                        forgetBucket()
                      }}
                      className={dateClass}
                    />
                  </label>
                </div>
              )}
              {chips.map(([name, label]) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setFilters((f) => ({ ...f, [name]: null }))}
                  aria-label={`Retirer le filtre ${label}`}
                  className="h-8 rounded-full bg-accent px-3.5 text-[13px] font-semibold text-on-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent"
                >
                  {label} ×
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-6 xl:grid-cols-12">
            <GoalTile
              className="md:col-span-3 md:row-span-3 xl:col-span-4 xl:row-span-2"
              isMine={isMine}
              year={year}
              score={scoreForYear(books, now)}
              breakdown={breakdownForYear(books, now)}
              pastYears={pastYears}
              readingGoals={readingGoals}
              historyOpen={historyOpen}
              onToggleHistory={() => setHistoryOpen((open) => !open)}
            />
            <BooksTile
              count={selection.length}
              counts={typeCounts(applyFilters(finished, filters, byYear, 'type'))}
              selected={filters.type}
              onSelect={(type) => toggle('type', type)}
            />
            <PagesTile
              pages={selection.reduce((sum, b) => sum + (b.page_count || 0), 0)}
              count={selection.length}
            />
            <PaceTile pace={pace} />
            <ActivityTile
              buckets={buckets}
              byYear={byYear}
              selected={filters.bucket}
              onSelect={(key) => toggle('bucket', key)}
              mode={mode}
              onModeChange={setMode}
              days={readingDays(selection, calendarRange)}
              calendarRange={calendarRange}
            />
            <RatingsTile
              groups={ratingSummary(applyFilters(finished, filters, byYear, 'rating'))}
              average={averageRating(selection)}
              selected={filters.rating}
              onSelect={(rating) => toggle('rating', rating)}
            />
            <LibraryTile totals={totals} counts={typeCounts(owned)} />
            <ShelfTile books={selection} />
          </div>

          {historyOpen && (
            <div className="fade-in mt-3.5 max-w-xl">
              <GoalHistorySection isMine={isMine} books={books} readingGoals={readingGoals} />
            </div>
          )}
        </>
      )}
    </DataTooltip>
  )
}
