import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate, useParams } from 'react-router-dom'
import { getBook, getSeriesSiblings, updateBook } from '../lib/books'
import { getMissingFields } from '../lib/bookCompleteness'
import {
  sortEditions,
  SPECIAL_EDITION_TYPES,
  FORMAT_TYPES,
  BINDING_TYPES,
} from '../lib/editionTypes'
import { useAuth } from '../hooks/useAuth'
import { useLibraryData } from '../hooks/useLibraryData'
import { STATUS_BADGE_CLASS, STATUS_LABELS, STATUS_ORDER } from '../lib/statusLabels'
import { describeError } from '../lib/errors'
import { BOOK_TYPES, SERIES_DRIVEN_TYPES } from '../lib/bookTypes'
import { backLinkClass } from '../lib/ui'
import { formatDate, todayDateOnly } from '../lib/dates'
import { navigateWithViewTransition, useGoBack } from '../lib/navigation'
import StarRating from '../components/StarRating'
import CoverLightbox from '../components/CoverLightbox'
import LoadingScreen from '../components/LoadingScreen'
import BookShelf from '../components/BookShelf'
import ReadingJourney from '../components/ReadingJourney'
import QuickRatingModal from '../components/QuickRatingModal'
import QuickPurchaseModal from '../components/QuickPurchaseModal'
import { buildTomeSlots } from '../lib/tomeSlots'
import { buildReadingJourney } from '../lib/readingJourney'
import { volumeLabel } from '../lib/volumeLabel'

// ordre des boutons d'état de la fiche : la wishlist, hors parcours, en dernier
const STATUS_CHOICES = ['to-read', 'reading', 'read', 'wishlist']

// `drawer` : présent quand la fiche s'affiche dans le volet (voir
// BookDrawer.jsx), absent sur la page entière (lien direct, statistiques).
export default function BookDetail({ drawer }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const goBack = useGoBack('/')
  const { user } = useAuth()
  const { members, upsertBook, allBooks } = useLibraryData()
  // Dans le volet, le livre est déjà connu de la collection : l'afficher tout
  // de suite évite un écran de chargement à chaque livre parcouru.
  const [book, setBook] = useState(() =>
    drawer ? (allBooks.find((b) => b.id === id) ?? null) : null,
  )
  const [loading, setLoading] = useState(() => !book)
  const [error, setError] = useState(null)
  const [coverExpanded, setCoverExpanded] = useState(false)
  const [statusSaving, setStatusSaving] = useState(false)
  const [statusError, setStatusError] = useState(null)
  const [seriesSiblings, setSeriesSiblings] = useState([])
  const [showRatingPrompt, setShowRatingPrompt] = useState(false)
  const [showPurchasePrompt, setShowPurchasePrompt] = useState(false)

  async function handleStatusChange(newStatus) {
    setStatusSaving(true)
    setStatusError(null)
    try {
      const patch = { status: newStatus }
      if (newStatus === 'reading' && !book.date_started) {
        patch.date_started = todayDateOnly()
      }
      if (newStatus === 'read' && !book.date_finished) {
        patch.date_finished = todayDateOnly()
      }

      // Un statut qui recule (ex. "Lu" -> "PAL" par erreur) rend les dates
      // déjà posées obsolètes : plutôt que de laisser une date de fin sur un
      // livre plus marqué comme lu (à corriger à la main sur la fiche), on
      // les efface automatiquement selon jusqu'où on recule.
      const oldRank = STATUS_ORDER.indexOf(book.status)
      const newRank = STATUS_ORDER.indexOf(newStatus)
      if (newRank < oldRank) {
        if (newRank < STATUS_ORDER.indexOf('reading')) {
          patch.date_started = null
          patch.date_finished = null
        } else {
          patch.date_finished = null
        }
        // Retour à la wishlist : le livre n'est plus (encore) possédé, un
        // prix/date d'achat n'a plus de sens non plus.
        if (newStatus === 'wishlist') {
          patch.price = null
          patch.purchase_date = null
        }
      }

      const wasUnrated = !book.rating
      const leavingWishlist = book.status === 'wishlist' && newStatus !== 'wishlist'
      const updated = await updateBook(id, patch)
      setBook(updated)
      upsertBook(updated)
      if (newStatus === 'read' && wasUnrated) {
        setShowRatingPrompt(true)
      } else if (leavingWishlist && !book.purchase_date) {
        setShowPurchasePrompt(true)
      }
    } catch (err) {
      setStatusError(describeError(err))
    } finally {
      setStatusSaving(false)
    }
  }

  async function handleQuickRate(rating) {
    setShowRatingPrompt(false)
    try {
      const updated = await updateBook(id, { rating })
      setBook(updated)
      upsertBook(updated)
    } catch (err) {
      setStatusError(describeError(err))
    }
  }

  async function handleQuickPurchase(patch) {
    setShowPurchasePrompt(false)
    try {
      const updated = await updateBook(id, patch)
      setBook(updated)
      upsertBook(updated)
    } catch (err) {
      setStatusError(describeError(err))
    }
  }

  useEffect(() => {
    let active = true
    getBook(id)
      .then((data) => {
        if (active) setBook(data)
      })
      .catch((err) => {
        if (active) setError(describeError(err))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [id])

  // Les autres tomes de la série (même propriétaire), pour la navigation
  // tome par tome. Juste id/series_index : pas besoin de la fiche complète.
  useEffect(() => {
    if (!book?.series) return
    let active = true
    getSeriesSiblings(book.series, book.user_id)
      .then((data) => {
        if (active) setSeriesSiblings(data)
      })
      .catch(() => {
        if (active) setSeriesSiblings([])
      })
    return () => {
      active = false
    }
  }, [book?.series, book?.user_id])

  const missingFields = book ? getMissingFields(book) : []

  const visibleSiblings = book?.series ? seriesSiblings : []
  const tomeSlots = buildTomeSlots(visibleSiblings)
  // Sans series_index sur au moins un tome, l'ordre des siblings est
  // arbitraire (celui de la base) : naviguer "précédent/suivant" dedans
  // serait aussi trompeur que l'ancienne fraction "12/17", donc on
  // désactive la navigation plutôt que de laisser croire à un ordre réel.
  const hasOrder = tomeSlots.length > 0
  const siblingIndex = visibleSiblings.findIndex((s) => s.id === id)
  const prevSibling =
    hasOrder && siblingIndex > 0 ? visibleSiblings[siblingIndex - 1] : null
  const nextSibling =
    hasOrder && siblingIndex >= 0 && siblingIndex < visibleSiblings.length - 1
      ? visibleSiblings[siblingIndex + 1]
      : null

  // replace: true pour ne pas empiler un tome par hop dans l'historique —
  // sinon "Retour à la collection" doit défaire toute la chaîne de tomes
  // visités avant de revenir en arrière.
  const goToSibling = useCallback(
    (sibling, direction) => {
      if (!sibling) return
      setCoverExpanded(false)
      if (drawer) {
        drawer.goTo(sibling.id)
        return
      }
      navigateWithViewTransition(navigate, `/books/${sibling.id}`, {
        direction,
        replace: true,
        preload: () => import('./BookDetail'),
      })
    },
    [navigate, drawer],
  )

  // Le sens de la transition suit la position dans la rangée (tomes puis
  // hors-séries), pas le numéro : un hors-série 1 est après le tome 40.
  function handleChipSelect(slot) {
    const from = tomeSlots.findIndex((s) => s.id === id)
    const to = tomeSlots.findIndex((s) => s.id === slot.id)
    goToSibling({ id: slot.id }, to < from ? 'back' : 'forward')
  }

  // Flèches du clavier : navigue vers le tome précédent/suivant, sauf si le
  // focus est dans un champ de formulaire (select du statut, etc.) ou que la
  // couverture est agrandie. Dans le volet, elles parcourent la liste des
  // livres : les tomes s'y choisissent par leurs pastilles.
  const inDrawer = Boolean(drawer)
  useEffect(() => {
    if (inDrawer) return
    function handleKeyDown(e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      if (coverExpanded) return
      const tag = document.activeElement?.tagName
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return
      if (e.key === 'ArrowLeft' && prevSibling) goToSibling(prevSibling, 'back')
      if (e.key === 'ArrowRight' && nextSibling) goToSibling(nextSibling, 'forward')
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [inDrawer, prevSibling, nextSibling, coverExpanded, goToSibling])

  if (loading) {
    return <LoadingScreen fullScreen={!drawer} />
  }

  if (error || !book) {
    return (
      <div className="flex justify-center px-6 py-16">
        <div className="max-w-sm w-full bg-card border border-ink/10 rounded-sm shadow-sm p-8 text-center">
          <p className="text-sm text-stamp mb-4">
            {error ?? 'Livre introuvable.'}
          </p>
          <button
            type="button"
            onClick={drawer ? drawer.close : goBack}
            className="text-sm text-accent underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-sm"
          >
            ← Retour à la collection
          </button>
        </div>
      </div>
    )
  }

  // Un manga/comics a quasi toujours le même titre que sa série (juste le
  // tome qui change) : la série + le tome priment sur le titre pour ces
  // types, comme sur la carte de la collection (BookCardVisual.jsx).
  const isSeriesVolume = SERIES_DRIVEN_TYPES.includes(book.type) && book.series

  // Les éditions "spéciale" (Collector, Illustrée...) sortent du lot des
  // badges texte pour un ruban doré bien visible ; Format/Reliure ont leur
  // propre ligne caractéristiques (voir plus bas) ; le reste (uniquement
  // les valeurs "Autre" en texte libre) garde le traitement badge habituel.
  const specialEditions = sortEditions(
    (book.edition ?? []).filter((e) => SPECIAL_EDITION_TYPES.includes(e)),
  )
  const formatValue = (book.edition ?? []).find((e) => FORMAT_TYPES.includes(e))
  const bindingValue = (book.edition ?? []).find((e) => BINDING_TYPES.includes(e))
  const otherEditions = sortEditions(
    (book.edition ?? []).filter(
      (e) =>
        !SPECIAL_EDITION_TYPES.includes(e) &&
        !FORMAT_TYPES.includes(e) &&
        !BINDING_TYPES.includes(e),
    ),
  )

  const bookOwner = members.find((m) => m.userId === book.user_id)
  const bookOwnerLabel = bookOwner?.displayName ?? bookOwner?.email ?? 'l’autre bibliothèque'
  const isOwner = book.user_id === user?.id

  const ownerAction = isOwner ? (
    <button
      type="button"
      onClick={() => navigate(`/books/${id}/edit`)}
      className="shrink-0 rounded-full border border-accent px-4 py-1.5 text-sm font-semibold text-accent hover:bg-accent/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      Modifier
    </button>
  ) : (
    <span className="shrink-0 font-mono text-xs uppercase tracking-widest text-brass">
      Livre de {bookOwnerLabel}
    </span>
  )

  const journey = buildReadingJourney(book)
  const seriesLine = isSeriesVolume
    ? volumeLabel(book)
    : [book.series, volumeLabel(book)].filter(Boolean).join(', ')

  // Seuls les champs remplis s'affichent ; les absents sont signalés en
  // dessous. Dates et prix sont dans le parcours, sauf en wishlist.
  const details = [
    ['Éditeur', book.publisher],
    ['Collection', book.collection],
    ['Format', [formatValue, bindingValue, ...otherEditions].filter(Boolean).join(', ')],
    ['Type', book.type !== 'book' && BOOK_TYPES[book.type]],
    ['Pages', book.page_count],
    ['ISBN', book.isbn],
    ['Traduction', book.translator?.join(', ')],
    ['Illustrations', book.illustrator?.join(', ')],
    ['Univers', book.universe],
    ['Acheté le', !journey && formatDate(book.purchase_date)],
    ['Prix', !journey && book.price != null && `${Number(book.price).toFixed(2)} €`],
    ['Ajouté le', book.created_at && formatDate(book.created_at.slice(0, 10))],
  ].filter(([, value]) => value)

  return (
    <div className={drawer ? '' : 'p-6'}>
      <div className={drawer ? '' : 'max-w-2xl mx-auto'}>
        {drawer ? (
          drawer.actionsSlot && createPortal(ownerAction, drawer.actionsSlot)
        ) : (
          <div className="flex items-center justify-between mb-4 gap-4">
            <button type="button" onClick={goBack} className={backLinkClass}>
              ← Retour à la collection
            </button>
            {ownerAction}
          </div>
        )}

        <article
          className={
            drawer ? '' : 'overflow-hidden bg-card border border-ink/10 rounded-sm shadow-sm'
          }
        >
          <BookShelf
            book={book}
            slots={tomeSlots}
            volume={isSeriesVolume && !book.is_off_series ? book.series_index : null}
            onSelect={handleChipSelect}
            onZoom={book.cover_url ? () => setCoverExpanded(true) : undefined}
          />

          <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-6 py-6 sm:px-8">
            <header className="flex flex-col gap-2">
              <h1 className="font-serif text-3xl font-medium leading-tight">
                {isSeriesVolume ? book.series : book.title}
              </h1>
              <p className={`text-sm text-ink/70 ${book.author?.length ? '' : 'italic'}`}>
                {book.author?.length ? book.author.join(', ') : 'Auteur non renseigné'}
                {seriesLine && <span className="not-italic"> · {seriesLine}</span>}
              </p>
              {/* sans numéro, les tranches ne peuvent pas être rangées */}
              {visibleSiblings.length > 1 && tomeSlots.length === 0 && (
                <p className="font-mono text-[11px] text-ink/70">
                  {visibleSiblings.length} tomes possédés
                </p>
              )}
              {(book.rating > 0 || book.tags?.length > 0 || specialEditions.length > 0) && (
                <div className="flex flex-wrap items-center gap-2">
                  {book.rating > 0 && <StarRating value={book.rating} readOnly size="sm" />}
                  {specialEditions.map((label, i) => (
                    <span
                      key={label}
                      className={`border-2 border-brass text-brass font-mono text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded-sm ${
                        i % 2 === 0 ? '-rotate-3' : 'rotate-3'
                      }`}
                    >
                      {label}
                    </span>
                  ))}
                  {book.tags?.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-ink/15 px-2.5 py-1 text-xs text-ink/80"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </header>

            <div>
              {isOwner ? (
                <div
                  role="group"
                  aria-label="Changer le statut"
                  className="inline-flex flex-wrap gap-0.5 rounded-3xl border border-ink/10 p-[3px]"
                >
                  {STATUS_CHOICES.map((value) => {
                    const active = book.status === value
                    return (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={active}
                        disabled={statusSaving}
                        onClick={() => !active && handleStatusChange(value)}
                        className={`h-9 rounded-full px-3.5 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60 ${
                          active
                            ? `${STATUS_BADGE_CLASS[value]} font-semibold`
                            : 'text-ink/70 hover:bg-ink/5'
                        }`}
                      >
                        {STATUS_LABELS[value]}
                      </button>
                    )
                  })}
                </div>
              ) : (
                <span
                  className={`font-mono text-xs uppercase rounded-full px-2 py-0.5 ${STATUS_BADGE_CLASS[book.status] ?? 'bg-ink/10 text-ink/70'}`}
                >
                  {STATUS_LABELS[book.status] ?? book.status}
                </span>
              )}
              {statusError && (
                <p role="alert" className="text-xs text-stamp mt-2">
                  {statusError}
                </p>
              )}
            </div>

            {book.description && (
              <p className="border-t border-ink/10 pt-6 text-sm leading-relaxed whitespace-pre-line">
                {book.description}
              </p>
            )}

            {(book.favorite_quote || book.notes) && (
              <div className="flex flex-col gap-2 border-l-2 border-accent pl-4">
                {book.favorite_quote && (
                  <blockquote className="font-serif text-xl italic whitespace-pre-line">
                    « {book.favorite_quote} »
                  </blockquote>
                )}
                {book.notes && (
                  <p className="text-sm leading-relaxed whitespace-pre-line">{book.notes}</p>
                )}
              </div>
            )}

            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4 border-t border-ink/10 pt-6">
              {details.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs text-ink/70">{label}</dt>
                  <dd className="text-sm break-words">{value}</dd>
                </div>
              ))}
            </dl>

            {missingFields.length > 0 && isOwner && (
              <button
                type="button"
                onClick={() => navigate(`/books/${id}/edit`)}
                className="self-center text-center text-sm text-accent underline underline-offset-4 hover:text-accent/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-sm"
              >
                {missingFields.length} champ{missingFields.length > 1 ? 's' : ''} à compléter :{' '}
                {missingFields.join(', ')}
              </button>
            )}

            {journey && <ReadingJourney journey={journey} status={book.status} />}
          </div>
        </article>
      </div>

      {coverExpanded && (
        <CoverLightbox
          src={book.cover_url}
          alt={book.title}
          onClose={() => setCoverExpanded(false)}
        />
      )}

      {showRatingPrompt && (
        <QuickRatingModal
          bookTitle={book.title}
          onRate={handleQuickRate}
          onSkip={() => setShowRatingPrompt(false)}
        />
      )}

      {showPurchasePrompt && (
        <QuickPurchaseModal
          bookTitle={book.title}
          bookAuthor={book.author?.length ? book.author.join(', ') : null}
          onConfirm={handleQuickPurchase}
          onSkip={() => setShowPurchasePrompt(false)}
        />
      )}
    </div>
  )
}
