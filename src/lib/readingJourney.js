import { formatDate, parseDateOnly, todayDateOnly } from './dates'

// Jours entre deux dates. Comme dans les statistiques, le même jour compte pour
// 1, et des dates incohérentes (fin avant le début) ne donnent rien.
function daysBetween(from, to) {
  if (!from || !to) return null
  const days = Math.round((parseDateOnly(to) - parseDateOnly(from)) / 86400000)
  return days < 0 ? null : Math.max(days, 1)
}

const plural = (days) => `${days} jour${days > 1 ? 's' : ''}`

// Une étape datée est faite ; atteinte sans date, elle manque ; sinon à venir.
function step(key, label, date, reached) {
  const state = date ? 'done' : reached ? 'missing' : 'pending'
  const text = date ? formatDate(date) : reached ? 'non renseigné' : 'à venir'
  return { key, label, state, text }
}

// Parcours de lecture d'un livre, affiché au bas de sa fiche : acheté,
// commencé, terminé, et la durée qui va avec son état. Un livre de la wishlist
// n'est pas encore possédé : il n'a pas de parcours.
export function buildReadingJourney(book, today = todayDateOnly()) {
  if (book.status === 'wishlist') return null

  const reading = book.status === 'reading'
  const read = book.status === 'read'
  const bought = step('bought', 'Acheté', book.purchase_date, true)
  if (book.price != null) {
    const price = `${Number(book.price).toFixed(2)} €`
    bought.text = book.purchase_date ? `${bought.text}, ${price}` : price
  }

  let summary = null
  if (read) {
    const days = daysBetween(book.date_started, book.date_finished)
    if (days) summary = `lu en ${plural(days)}`
  } else if (reading) {
    const days = daysBetween(book.date_started, today)
    if (days) summary = `en cours depuis ${plural(days)}`
  } else {
    const days = daysBetween(book.purchase_date, today)
    if (days) summary = `dans la pile depuis ${plural(days)}`
  }

  return {
    summary,
    steps: [
      bought,
      step('started', 'Commencé', book.date_started, reading || read),
      step('finished', 'Terminé', book.date_finished, read),
    ],
  }
}
