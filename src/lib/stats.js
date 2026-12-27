import { BOOK_TYPES } from './bookTypes'
import { parseDateOnly, toDateKey } from './dates'
import { bookPoints, TYPE_POINTS } from './points'

// Calculs de la page Statistiques, sortis du composant pour pouvoir être
// testés. Ce sont des fonctions pures : la date du jour est passée en
// paramètre (`now`) au lieu d'être lue ici.

// Nombre de livres par valeur d'un champ, du plus fréquent au moins fréquent
// (les livres sans valeur sont ignorés).
export function countBy(books, field, key) {
  const counts = new Map()
  for (const book of books) {
    const value = book[field]
    if (value) counts.set(value, (counts.get(value) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ [key]: name, count }))
    .sort((a, b) => b.count - a.count)
}

export function statusTotals(books) {
  const counts = { read: 0, reading: 0, 'to-read': 0, wishlist: 0 }
  let spent = 0
  for (const b of books) {
    counts[b.status] = (counts[b.status] ?? 0) + 1
    if (b.status !== 'wishlist') spent += Number(b.price) || 0
  }
  return {
    readCount: counts.read,
    readingCount: counts.reading,
    toReadCount: counts['to-read'],
    wishlistCount: counts.wishlist,
    totalSpent: spent,
  }
}

export function scoreForYear(books, now) {
  const year = String(now.getFullYear())
  return books
    .filter((b) => b.date_finished?.startsWith(year))
    .reduce((sum, b) => sum + bookPoints(b), 0)
}

export function breakdownForYear(books, now) {
  const year = String(now.getFullYear())
  const counts = { book: 0, bd: 0, comics: 0, manga: 0 }
  for (const b of books) {
    if (!b.date_finished?.startsWith(year)) continue
    counts[b.type ?? 'book'] += 1
  }
  return Object.entries(BOOK_TYPES)
    .map(([key, label]) => ({
      key,
      label,
      count: counts[key],
      points: counts[key] * TYPE_POINTS[key],
    }))
    .filter((entry) => entry.count > 0)
}

export function typeCounts(books) {
  const counts = { book: 0, bd: 0, comics: 0, manga: 0 }
  for (const b of books) counts[b.type ?? 'book'] += 1
  return counts
}

export function tagStatistics(books) {
  const map = new Map()
  for (const book of books) {
    for (const tag of book.tags ?? []) {
      const entry = map.get(tag) ?? { tag, count: 0, ratingSum: 0, ratingCount: 0 }
      entry.count += 1
      if (book.rating) {
        entry.ratingSum += book.rating
        entry.ratingCount += 1
      }
      map.set(tag, entry)
    }
  }
  return [...map.values()]
    .map((e) => ({
      ...e,
      avgRating: e.ratingCount ? e.ratingSum / e.ratingCount : null,
    }))
    .sort((a, b) => b.count - a.count)
}

// Bornes de la période sélectionnée : elle pilote tout le tableau de bord,
// sauf l'objectif annuel et la bibliothèque.
export function computePeriodRange(period, customFrom, customTo, now) {
  if (period === 'year') {
    return { start: new Date(now.getFullYear(), 0, 1), end: now }
  }
  if (period === 'rolling12') {
    return { start: new Date(now.getFullYear(), now.getMonth() - 11, 1), end: now }
  }
  if (period === 'custom') {
    return {
      start: customFrom ? parseDateOnly(customFrom) : null,
      end: customTo ? parseDateOnly(customTo) : now,
    }
  }
  return { start: null, end: now }
}

export function booksFinishedInPeriod(books, periodRange) {
  return books.filter((b) => {
    if (!b.date_finished) return false
    const d = parseDateOnly(b.date_finished)
    if (periodRange.start && d < periodRange.start) return false
    return d <= periodRange.end
  })
}

// Un mois par barre, sur la période sélectionnée, plafonné à 12 barres
// (les 12 derniers mois de la période) pour rester lisible même avec
// "Tout" sélectionné sur plusieurs années.
export function monthlyFinishedBuckets(finishedInPeriod, periodRange) {
  const end = periodRange.end
  const cappedStart = new Date(end.getFullYear(), end.getMonth() - 11, 1)
  const start =
    periodRange.start && periodRange.start > cappedStart
      ? new Date(periodRange.start.getFullYear(), periodRange.start.getMonth(), 1)
      : cappedStart

  const months = []
  const cursor = new Date(start)
  while (cursor <= end) {
    months.push({
      key: `${cursor.getFullYear()}-${cursor.getMonth()}`,
      count: 0,
      shortLabel: new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(
        cursor,
      ),
      fullLabel: new Intl.DateTimeFormat('fr-FR', {
        month: 'long',
        year: 'numeric',
      }).format(cursor),
    })
    cursor.setMonth(cursor.getMonth() + 1)
  }
  const byKey = new Map(months.map((m) => [m.key, m]))
  for (const book of finishedInPeriod) {
    const [y, m] = book.date_finished.split('-').map(Number)
    const bucket = byKey.get(`${y}-${m - 1}`)
    if (bucket) bucket.count += 1
  }
  return months
}

export function computePaceStats(finishedInPeriod, periodRange) {
  const pagesRead = finishedInPeriod.reduce(
    (sum, b) => sum + (b.page_count || 0),
    0,
  )

  // Un livre commencé et fini le même jour compte comme 1 jour de lecture,
  // pas 0 : ce plancher s'applique après avoir écarté les dates
  // incohérentes (fini avant d'être commencé), qui restent filtrées comme
  // avant plutôt que remontées à 1.
  const durations = finishedInPeriod
    .filter((b) => b.date_started && b.date_finished)
    .map((b) => ({
      book: b,
      days: Math.round(
        (parseDateOnly(b.date_finished) - parseDateOnly(b.date_started)) /
          86400000,
      ),
    }))
    .filter((d) => d.days >= 0)
    .map((d) => (d.days === 0 ? { ...d, days: 1 } : d))

  const avgDays = durations.length
    ? durations.reduce((sum, d) => sum + d.days, 0) / durations.length
    : null
  const fastest = durations.length
    ? durations.reduce((a, b) => (b.days < a.days ? b : a))
    : null
  const slowest = durations.length
    ? durations.reduce((a, b) => (b.days > a.days ? b : a))
    : null

  let spanStart = periodRange.start
  if (!spanStart && finishedInPeriod.length > 0) {
    const earliest = finishedInPeriod.reduce(
      (min, b) => (b.date_finished < min ? b.date_finished : min),
      finishedInPeriod[0].date_finished,
    )
    spanStart = parseDateOnly(earliest)
  }
  const monthsSpan = spanStart
    ? Math.max(
        1,
        (periodRange.end.getFullYear() - spanStart.getFullYear()) * 12 +
          (periodRange.end.getMonth() - spanStart.getMonth()) +
          1,
      )
    : 1
  const perMonth = finishedInPeriod.length / monthsSpan

  return { pagesRead, avgDays, fastest, slowest, perMonth }
}

export function averageRating(finishedInPeriod) {
  const rated = finishedInPeriod.filter((b) => b.rating > 0)
  if (!rated.length) return null
  return rated.reduce((sum, b) => sum + b.rating, 0) / rated.length
}

// Lignes de notes du tableau de bord : les demi-étoiles sont regroupées, leur
// détail reste disponible au survol.
export const RATING_GROUPS = [
  { label: '5 ★', values: [5] },
  { label: '4 à 4,5', values: [4.5, 4] },
  { label: '3 à 3,5', values: [3.5, 3] },
  { label: '2 à 2,5', values: [2.5, 2] },
  { label: 'Jusqu’à 1,5', values: [1.5, 1, 0.5] },
  { label: 'Non noté', values: [0] },
]

const ratingValue = (book) => Math.round((book.rating || 0) * 2) / 2

export function ratingGroupIndex(book) {
  const value = ratingValue(book)
  return RATING_GROUPS.findIndex((group) => group.values.includes(value))
}

export function ratingSummary(books) {
  return RATING_GROUPS.map((group) => {
    const detail = group.values.map((value) => ({
      value,
      count: books.filter((b) => ratingValue(b) === value).length,
    }))
    return {
      label: group.label,
      count: detail.reduce((sum, d) => sum + d.count, 0),
      detail,
    }
  })
}

// Au-delà de douze mois, le graphique passe à une colonne par année.
export function isGroupedByYear(period, periodRange) {
  if (period === 'all') return true
  if (period !== 'custom') return false
  const { start, end } = periodRange
  if (!start) return true
  return (end.getFullYear() - start.getFullYear()) * 12 + end.getMonth() - start.getMonth() >= 12
}

// Colonne du graphique à laquelle appartient un livre fini : « 2026 » ou
// « 2026-7 » (mois compté à partir de 0, comme monthlyFinishedBuckets).
export function bucketKey(book, byYear) {
  const [year, month] = book.date_finished.split('-').map(Number)
  return byYear ? String(year) : `${year}-${month - 1}`
}

export function chartBuckets(finishedInPeriod, periodRange, byYear) {
  if (!byYear) return monthlyFinishedBuckets(finishedInPeriod, periodRange)

  const years = finishedInPeriod.map((b) => Number(b.date_finished.slice(0, 4)))
  const last = periodRange.end.getFullYear()
  const first = periodRange.start?.getFullYear() ?? Math.min(last, ...years)
  const buckets = []
  for (let year = first; year <= last; year++) {
    const key = String(year)
    buckets.push({
      key,
      count: years.filter((y) => y === year).length,
      shortLabel: key,
      fullLabel: key,
    })
  }
  return buckets
}

// Bornes d'une colonne, limitées à la période : sert au calcul du rythme quand
// le tableau de bord est filtré sur un mois ou une année.
export function bucketRange(key, periodRange) {
  const [year, month] = key.split('-').map(Number)
  const start = new Date(year, month ?? 0, 1)
  const end = month === undefined ? new Date(year, 11, 31) : new Date(year, month + 1, 0)
  return {
    start: periodRange.start && periodRange.start > start ? periodRange.start : start,
    end: periodRange.end < end ? periodRange.end : end,
  }
}

// Filtres cliqués sur le tableau de bord. `skip` ignore l'un d'eux : chaque
// graphique garde ainsi visibles les autres choix possibles de son axe.
export function applyFilters(books, { bucket, type, rating }, byYear, skip) {
  return books.filter(
    (b) =>
      (skip === 'bucket' || bucket === null || bucketKey(b, byYear) === bucket) &&
      (skip === 'type' || type === null || (b.type ?? 'book') === type) &&
      (skip === 'rating' || rating === null || ratingGroupIndex(b) === rating),
  )
}

// Fenêtre du calendrier : l'année civile pour « Cette année », sinon les 53
// dernières semaines de la période (ou la période entière si elle est plus
// courte).
export function calendarWindow(period, periodRange) {
  const { start, end } = periodRange
  if (period === 'year') {
    return { start: new Date(end.getFullYear(), 0, 1), end: new Date(end.getFullYear(), 11, 31) }
  }
  const earliest = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 52 * 7)
  return { start: period === 'custom' && start && start > earliest ? start : earliest, end }
}

// Nombre de livres en cours de lecture pour chaque jour de la fenêtre : tous
// les jours entre le début et la fin. Sans date de début (ou incohérente), seul
// le jour de fin compte.
export function readingDays(books, window) {
  const days = new Map()
  for (const b of books) {
    if (!b.date_finished) continue
    const finished = parseDateOnly(b.date_finished)
    let started = b.date_started ? parseDateOnly(b.date_started) : finished
    if (started > finished) started = finished
    const cursor = new Date(started > window.start ? started : window.start)
    const last = finished < window.end ? finished : window.end
    while (cursor <= last) {
      const key = toDateKey(cursor)
      days.set(key, (days.get(key) ?? 0) + 1)
      cursor.setDate(cursor.getDate() + 1)
    }
  }
  return days
}
