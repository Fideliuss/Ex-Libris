import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useCollectionFilters } from '../hooks/useCollectionFilters'
import { useAuth } from '../hooks/useAuth'
import { bulkDeleteBooks, bulkSetField, bulkUpdateBooks } from '../lib/books'
import { isBookIncomplete } from '../lib/bookCompleteness'
import { bookMatchesFilters, computeFacets } from '../lib/collectionFilters'
import { SORT_OPTIONS, groupKeyFor } from '../lib/collectionSort'
import { sortedUnique } from '../lib/text'
import { nullIfEmpty } from '../lib/bookPayload'
import { useHouseholdBooks } from '../hooks/useHouseholdBooks'
import { describeError } from '../lib/errors'
import BookCard from '../components/BookCard'
import CollectionFilters from '../components/CollectionFilters'
import BulkActionBar from '../components/BulkActionBar'
import LoadingScreen from '../components/LoadingScreen'
import Modal from '../components/Modal'
import { useMediaQuery } from '../hooks/useMediaQuery'
import EmptyState from '../components/EmptyState'
import AlphabetIndex from '../components/AlphabetIndex'
import { prefersReducedMotion } from '../lib/motion'
import { safeLocal, safeSession } from '../lib/safeStorage'
import { primaryButtonClass, secondaryButtonClass, labelClass } from '../lib/ui'

const SORT_GROUPS = [
  { label: 'Alphabétique', keys: ['title', 'author'] },
  { label: 'Chronologique', keys: ['recent', 'finished'] },
  { label: 'Évaluation & série', keys: ['rating', 'status', 'tome'] },
]

const SCROLL_KEY = 'exlibris:collectionScroll'
const FILTERS_HIDDEN_KEY = 'exlibris:collectionFiltersHidden'

const TAB_TITLES = { collection: 'Collection', wishlist: 'Wishlist', todo: 'À compléter' }

export default function Collection() {
  const { user } = useAuth()
  const { members, ownerId, isMine, books, loading, error, refresh } = useHouseholdBooks()
  const selectedMember = members.find((m) => m.userId === ownerId)
  const selectedLabel = selectedMember?.displayName ?? selectedMember?.email

  const {
    filters,
    hasActiveFilters,
    setFilter,
    setSelectedTags,
    setSeries,
    resetFilters,
    sort,
    setSort,
    direction,
    toggleDirection,
    collectionTab,
    setCollectionTab,
  } = useCollectionFilters(user?.id)
  const { search, selectedTags, publisher, author, collection, edition, series, universe, type, status } =
    filters

  // Colonne à gauche à partir de 1024 px (repliable, choix mémorisé), panneau
  // à la demande en dessous.
  const wide = useMediaQuery('(min-width: 1024px)')
  const [filtersHidden, setFiltersHidden] = useState(
    () => safeLocal.get(FILTERS_HIDDEN_KEY) === '1',
  )
  const [panelOpen, setPanelOpen] = useState(false)

  function toggleSidebar() {
    safeLocal.set(FILTERS_HIDDEN_KEY, filtersHidden ? '0' : '1')
    setFiltersHidden(!filtersHidden)
  }

  const [selectionMode, setSelectionMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState(() => new Set())
  const [bulkWorking, setBulkWorking] = useState(false)
  const [bulkError, setBulkError] = useState(null)

  // Changer d'onglet ou de bibliothèque (depuis la barre du haut) abandonne la
  // sélection en cours : elle porte sur des livres qui ne sont plus affichés.
  const viewKey = `${ownerId}:${collectionTab}`
  const [selectionView, setSelectionView] = useState(viewKey)
  if (selectionView !== viewKey) {
    setSelectionView(viewKey)
    exitSelectionMode()
  }

  // Retrouve la position de scroll en revenant d'une fiche livre, plutôt que
  // de repartir en haut de la page à chaque retour. Sauvegardée en continu
  // pendant le scroll plutôt qu'au démontage : `navigateWithViewTransition`
  // remplace le DOM de la page (via flushSync) avant que le nettoyage de cet
  // effet ne s'exécute, et la nouvelle page (BookDetail, bien plus courte le
  // temps de son propre chargement) fait retomber `window.scrollY` à 0 avant
  // même qu'on ait pu le lire — confirmé en pratique (valeur toujours à 0 au
  // démontage). D'où le throttle par rAF : un listener de scroll simple sans
  // ça écrirait dans le storage à chaque pixel défilé.
  useEffect(() => {
    let ticking = false
    function handleScroll() {
      if (ticking) return
      ticking = true
      requestAnimationFrame(() => {
        safeSession.set(SCROLL_KEY, String(window.scrollY))
        ticking = false
      })
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    if (loading) return
    const saved = safeSession.get(SCROLL_KEY)
    if (saved === null) return
    safeSession.remove(SCROLL_KEY)
    requestAnimationFrame(() => window.scrollTo(0, Number(saved)))
  }, [loading])

  // Un filtre actif réduit les options proposées par les AUTRES filtres :
  // sélectionner Type = Manga ne laisse plus apparaître, dans la liste
  // Auteur, que les auteurs ayant au moins un manga (EXL D.1). Voir
  // collectionFilters.js pour la logique et ses tests.
  // Options de tous les filtres calculées en une seule passe sur les livres
  // (voir computeFacets) plutôt qu'un refiltrage complet par champ.
  const facets = useMemo(() => computeFacets(books, filters), [books, filters])
  const {
    tags,
    publisher: publishers,
    author: authors,
    collection: collections,
    edition: editions,
    series: seriesList,
    universe: universeList,
    statusCounts,
  } = facets

  const selectedBooksTags = useMemo(() => {
    const all = []
    for (const book of books) {
      if (selectedIds.has(book.id)) all.push(...(book.tags ?? []))
    }
    return sortedUnique(all)
  }, [books, selectedIds])

  // La wishlist a son propre onglet (voir plus bas) : la Collection
  // elle-même ne montre que ce qui est vraiment possédé, pas ce qu'on
  // aimerait avoir un jour.
  const collectionBooks = useMemo(
    () => books.filter((book) => book.status !== 'wishlist'),
    [books],
  )
  const wishlistBooks = useMemo(
    () => books.filter((book) => book.status === 'wishlist'),
    [books],
  )

  // Livres sans ISBN ni les champs qu'un scan ISBN réussi remplit
  // normalement tout seul (couverture, auteur, éditeur, pages, description) :
  // à compléter à la main. Basé sur ce qu'on possède : un livre encore en
  // wishlist n'a pas vocation à être "complété" avant d'être acheté.
  const incompleteBooks = useMemo(() => {
    return collectionBooks.filter(isBookIncomplete)
  }, [collectionBooks])

  // Chaque option de tri reste "croissante" par nature (compare() ci-dessus) ;
  // inverser le signe du résultat inverse aussi bien le critère principal que
  // le départage alphabétique (les deux sont chaînés par `||`), donc ça
  // retourne bien tout l'ordre plutôt que juste le premier critère.
  const effectiveCompare = useMemo(() => {
    const compare = SORT_OPTIONS[sort].compare
    return direction === 'desc' ? (a, b) => -compare(a, b) : compare
  }, [sort, direction])

  const tabBooks =
    collectionTab === 'wishlist'
      ? wishlistBooks
      : collectionTab === 'todo'
        ? incompleteBooks
        : collectionBooks

  // Nombre de livres de l'onglet par type, les autres filtres appliqués.
  const typeCounts = useMemo(() => {
    const counts = {}
    for (const book of tabBooks) {
      if (bookMatchesFilters(book, filters, 'type')) counts[book.type] = (counts[book.type] ?? 0) + 1
    }
    return counts
  }, [tabBooks, filters])

  const filteredBooks = useMemo(() => {
    // Aucune exclusion : la liste réellement affichée respecte tous les
    // filtres actifs, contrairement aux listes d'options ci-dessus qui en
    // excluent chacune un pour rester choisissables.
    return tabBooks.filter((book) => bookMatchesFilters(book, filters, null))
  }, [tabBooks, filters])

  const sortedBooks = useMemo(
    () => [...filteredBooks].sort(effectiveCompare),
    [filteredBooks, effectiveCompare],
  )

  const visibleBooks = sortedBooks

  // Une entrée "header" avant chaque nouveau groupe (lettre/mois/statut),
  // ou juste les livres si le tri actif ne se groupe pas (note, tome).
  const gridItems = useMemo(() => {
    const items = []
    let lastKey
    for (const book of visibleBooks) {
      const key = groupKeyFor(book, sort)
      if (key !== null && key !== lastKey) {
        items.push({ type: 'header', renderKey: `h-${key}`, label: key })
      }
      items.push({ type: 'book', renderKey: book.id, book })
      lastKey = key
    }
    return items
  }, [visibleBooks, sort])

  // La barre alphabétique n'a de sens que pour les tris Titre/Auteur : ce
  // sont les seuls où l'en-tête de groupe est une simple lettre (voir
  // groupKeyFor). Sur les autres tris, elle reste masquée.
  const availableLetters = useMemo(() => {
    if (sort !== 'title' && sort !== 'author') return null
    const set = new Set()
    for (const item of gridItems) {
      if (item.type === 'header' && item.label.length === 1) set.add(item.label)
    }
    return set
  }, [gridItems, sort])

  // Surligne dans la barre la lettre du groupe actuellement en haut de
  // l'écran, pour se repérer pendant le scroll. `availableLetters` respecte
  // déjà l'ordre d'affichage réel (A->Z ou Z->A selon `direction`, puisqu'il
  // est construit depuis gridItems) : on peut donc s'y fier tel quel plutôt
  // que de forcer un tri alphabétique qui casserait le cas décroissant.
  const [activeLetter, setActiveLetter] = useState(null)
  useEffect(() => {
    // Rien à observer, et de toute façon la barre ne s'affiche pas dans ce
    // cas (voir plus bas) : `activeLetter` peut rester tel quel, il sera
    // recalculé dès qu'il y aura de nouveau des lettres à suivre.
    if (!availableLetters || availableLetters.size === 0) return
    const letters = [...availableLetters]
    let ticking = false
    function computeActive() {
      if (ticking) return
      ticking = true
      requestAnimationFrame(() => {
        let current = null
        // Sous la barre du haut quand elle reste à l'écran.
        const headerBottom = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0
        const threshold = Math.max(96, headerBottom + 32)
        for (const letter of letters) {
          const el = document.getElementById(`h-${letter}`)
          if (el && el.getBoundingClientRect().top <= threshold) {
            current = letter
          } else {
            break
          }
        }
        setActiveLetter(current)
        ticking = false
      })
    }
    computeActive()
    window.addEventListener('scroll', computeActive, { passive: true })
    return () => window.removeEventListener('scroll', computeActive)
  }, [availableLetters])

  function scrollToLetter(letter) {
    document.getElementById(`h-${letter}`)?.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  // Une recherche/filtre sans résultat dans Collection ou Wishlist peut très
  // bien avoir une correspondance dans l'autre onglet (ex: un titre encore
  // en wishlist alors qu'on est sur Collection) — sans indice, ça ressemble
  // à "ce livre n'existe pas" plutôt qu'à "il est juste ailleurs" (EXL D.2).
  // "À compléter" n'est pas concerné : c'est un sous-ensemble de Collection
  // (les livres incomplets qu'on possède déjà), donc une absence là n'a pas
  // la même ambiguïté — soit le livre est complet, soit il est en wishlist
  // et Collection le signale déjà.
  const otherTabMatchCount = useMemo(() => {
    if (collectionTab !== 'collection' && collectionTab !== 'wishlist') return 0
    if (filteredBooks.length > 0) return 0
    const otherPool = collectionTab === 'collection' ? wishlistBooks : collectionBooks
    return otherPool.filter((b) => bookMatchesFilters(b, filters, null)).length
  }, [collectionTab, filteredBooks, wishlistBooks, collectionBooks, filters])

  // Références stables : BookCard est mémoïsé, des callbacks recréés à chaque
  // render annuleraient ce gain (cocher une carte re-rendrait toute la grille).
  const handleStartSelection = useCallback((id) => {
    setSelectionMode(true)
    setSelectedIds(new Set([id]))
  }, [setSelectionMode, setSelectedIds])

  const toggleSelect = useCallback((id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  function toggleSelectAll() {
    setSelectedIds((prev) =>
      prev.size === visibleBooks.length
        ? new Set()
        : new Set(visibleBooks.map((b) => b.id)),
    )
  }

  function exitSelectionMode() {
    setSelectionMode(false)
    setSelectedIds(new Set())
    setBulkError(null)
  }

  async function runBulkAction(fn) {
    setBulkWorking(true)
    setBulkError(null)
    try {
      await fn()
      await refresh()
      exitSelectionMode()
    } catch (err) {
      setBulkError(describeError(err))
    } finally {
      setBulkWorking(false)
    }
  }

  function handleBulkDelete() {
    return runBulkAction(() => bulkDeleteBooks([...selectedIds]))
  }

  // Statut/Type ne sont jamais vides (des select avec valeur par défaut) :
  // seuls les champs texte/tableau ont besoin d'être normalisés en null
  // pour rester cohérents avec la fiche livre (BookForm.jsx) plutôt que de
  // stocker une chaîne ou un tableau vide.
  function normalizeBulkValue(targetField, raw) {
    if (targetField === 'edition') return nullIfEmpty(raw)
    if (typeof raw === 'string') return raw.trim() || null
    return raw
  }

  function handleBulkApplyField(targetField, raw) {
    const patchValue = normalizeBulkValue(targetField, raw)
    return runBulkAction(() =>
      bulkSetField([...selectedIds], { [targetField]: patchValue }),
    )
  }

  const booksById = useMemo(() => new Map(books.map((b) => [b.id, b])), [books])

  function handleBulkAddTag(newTag) {
    const clean = newTag.trim()
    if (!clean) return Promise.resolve()
    return runBulkAction(() =>
      bulkUpdateBooks(
        [...selectedIds].map((id) => ({
          id,
          patch: { tags: [...new Set([...(booksById.get(id)?.tags ?? []), clean])] },
        })),
      ),
    )
  }

  function handleBulkRemoveTag(tagsToRemove) {
    if (!tagsToRemove?.length) return Promise.resolve()
    return runBulkAction(() =>
      bulkUpdateBooks(
        [...selectedIds].map((id) => ({
          id,
          patch: {
            tags: (booksById.get(id)?.tags ?? []).filter((t) => !tagsToRemove.includes(t)),
          },
        })),
      ),
    )
  }

  const hasBooks = !loading && !error && books.length > 0
  const showSidebar = hasBooks && wide && !filtersHidden
  const activeFilterCount =
    [publisher, author, collection, edition, series, universe, type, status].filter(Boolean)
      .length + (selectedTags.length > 0 ? 1 : 0)
  const hasLetters = Boolean(availableLetters?.size)

  const filterPanel = (
    <CollectionFilters
      showStatus={collectionTab === 'collection'}
      status={status}
      onStatusChange={setFilter.status}
      statusCounts={statusCounts}
      type={type}
      onTypeChange={setFilter.type}
      typeCounts={typeCounts}
      selectedTags={selectedTags}
      onSelectedTagsChange={setSelectedTags}
      tags={tags}
      publisher={publisher}
      onPublisherChange={setFilter.publisher}
      publishers={publishers}
      author={author}
      onAuthorChange={setFilter.author}
      authors={authors}
      collection={collection}
      onCollectionChange={setFilter.collection}
      collections={collections}
      edition={edition}
      onEditionChange={setFilter.edition}
      editions={editions}
      series={series}
      onSeriesChange={setSeries}
      seriesList={seriesList}
      universe={universe}
      onUniverseChange={setFilter.universe}
      universeList={universeList}
      hasActiveFilters={hasActiveFilters}
      onReset={resetFilters}
    />
  )

  const toolbarLinkClass =
    'text-sm text-ink/70 hover:text-accent underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-sm'

  return (
    <div className={selectionMode ? 'pb-40' : 'pb-24'}>
      <div className="lg:flex">
        {showSidebar && (
          <aside
            aria-label="Filtres"
            className={`w-60 shrink-0 self-start sticky top-(--header-h) h-[calc(100dvh-var(--header-h))] overflow-y-auto overscroll-contain [scrollbar-width:thin] border-r border-ink/10 px-6 py-5 ${selectionMode ? 'pb-40' : ''}`}
          >
            <div className="flex items-center justify-between mb-5">
              <p className="text-sm font-semibold">Filtres</p>
              <button type="button" onClick={toggleSidebar} className={toolbarLinkClass}>
                Masquer
              </button>
            </div>
            {filterPanel}
          </aside>
        )}

        <main
          key={ownerId}
          className={`flex-1 min-w-0 pt-6 pl-6 lg:pl-8 fade-in ${
            hasLetters ? 'pr-6 sm:pr-14' : 'pr-6 lg:pr-8'
          }`}
        >
        {hasBooks && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3 mb-5">
            <h1 className="font-serif text-3xl lg:text-4xl">{TAB_TITLES[collectionTab]}</h1>
            {selectionMode ? (
              <div className="flex items-center gap-3">
                <p className="font-mono text-xs text-ink/70">
                  {selectedIds.size} sélectionné{selectedIds.size > 1 ? 's' : ''}
                </p>
                <button
                  type="button"
                  onClick={toggleSelectAll}
                  className="text-xs text-accent underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-sm"
                >
                  {selectedIds.size === visibleBooks.length
                    ? 'Tout désélectionner'
                    : 'Tout sélectionner'}
                </button>
              </div>
            ) : (
              <p className="font-mono text-xs text-ink/70">
                {filteredBooks.length} livre{filteredBooks.length > 1 ? 's' : ''}
                {hasActiveFilters ? ` sur ${tabBooks.length}` : ''}
              </p>
            )}

            <div className="hidden sm:block flex-1" />

            <input
              type="search"
              value={search}
              onChange={(e) => setFilter.search(e.target.value)}
              placeholder="Titre, auteur ou ISBN"
              aria-label="Rechercher par titre, auteur ou ISBN"
              className="w-full sm:w-64 border-b border-ink/20 bg-transparent py-2 text-sm placeholder:text-ink/70 focus:outline-none focus:border-accent"
            />

            {!wide ? (
              <button
                type="button"
                onClick={() => setPanelOpen(true)}
                aria-haspopup="dialog"
                className={`rounded-full px-3 py-1.5 text-sm ${secondaryButtonClass}`}
              >
                Filtres{activeFilterCount > 0 && ` (${activeFilterCount})`}
              </button>
            ) : (
              filtersHidden && (
                <button type="button" onClick={toggleSidebar} className={toolbarLinkClass}>
                  Afficher les filtres{activeFilterCount > 0 && ` (${activeFilterCount})`}
                </button>
              )
            )}

            {isMine && visibleBooks.length > 0 && (
              <button
                type="button"
                onClick={() => (selectionMode ? exitSelectionMode() : setSelectionMode(true))}
                className={toolbarLinkClass}
              >
                {selectionMode ? 'Annuler' : 'Sélectionner'}
              </button>
            )}
            {!selectionMode && visibleBooks.length > 0 && (
              <div className="flex items-center gap-1">
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  aria-label="Trier par"
                  className="rounded-sm border border-ink/20 bg-surface px-2 py-1 text-xs text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  {SORT_GROUPS.map((group) => (
                    <optgroup key={group.label} label={group.label}>
                      {group.keys.map((key) => (
                        <option key={key} value={key}>
                          {SORT_OPTIONS[key].label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={toggleDirection}
                  title={
                    direction === 'desc'
                      ? 'Ordre décroissant (cliquer pour inverser)'
                      : 'Ordre croissant (cliquer pour inverser)'
                  }
                  aria-label="Inverser l'ordre du tri"
                  className="rounded-sm border border-ink/20 bg-surface w-7 h-7 flex items-center justify-center text-ink/70 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <span aria-hidden="true">{direction === 'desc' ? '↓' : '↑'}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {loading ? (
          <LoadingScreen fullScreen={false} />
        ) : error ? (
          <p role="alert" className="text-sm text-stamp text-center py-16">
            Erreur : {error}
          </p>
        ) : books.length === 0 ? (
          <EmptyState
            title={
              isMine
                ? 'Ta bibliothèque est vide'
                : `La bibliothèque de ${selectedLabel} est vide`
            }
          >
            {isMine ? (
              <>
                <p className="text-sm text-ink/70 mb-6">
                  Ajoute ton premier livre pour commencer à suivre tes
                  lectures.
                </p>
                <Link
                  to="/books/new"
                  className={`inline-block rounded-full px-4 py-2 text-sm ${primaryButtonClass}`}
                >
                  Ajouter un livre
                </Link>
              </>
            ) : (
              <p className="text-sm text-ink/70">
                Rien à afficher pour l'instant.
              </p>
            )}
          </EmptyState>
        ) : collectionTab === 'todo' && incompleteBooks.length === 0 ? (
          <EmptyState title="Tout est renseigné 🎉">
            <p className="text-sm text-ink/70">
              Aucun livre à compléter pour l'instant.
            </p>
          </EmptyState>
        ) : collectionTab === 'wishlist' && wishlistBooks.length === 0 ? (
          <EmptyState title="Ta wishlist est vide">
            <p className="text-sm text-ink/70">
              Ajoute un livre en statut Wishlist pour le retrouver ici.
            </p>
          </EmptyState>
        ) : collectionTab === 'collection' && collectionBooks.length === 0 ? (
          <EmptyState title="Pas encore de livre en collection">
            <p className="text-sm text-ink/70">
              Tout est encore dans la wishlist pour l'instant.
            </p>
          </EmptyState>
        ) : (collectionTab === 'collection' ||
            collectionTab === 'wishlist' ||
            collectionTab === 'todo') &&
          filteredBooks.length === 0 ? (
          <EmptyState title="Aucun livre ne correspond">
            <p className="text-sm text-ink/70 mb-6">
              {otherTabMatchCount > 0 ? (
                <>
                  Essaie d'autres critères, ou{' '}
                  <button
                    type="button"
                    onClick={() =>
                      setCollectionTab(
                        collectionTab === 'collection' ? 'wishlist' : 'collection',
                      )
                    }
                    className="text-accent underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-sm"
                  >
                    {otherTabMatchCount} résultat
                    {otherTabMatchCount > 1 ? 's' : ''} dans{' '}
                    {collectionTab === 'collection' ? 'la Wishlist' : 'la Collection'} →
                  </button>
                </>
              ) : (
                "Essaie d'autres critères de recherche ou de filtres."
              )}
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className={`rounded-full px-4 py-2 text-sm ${secondaryButtonClass}`}
            >
              Réinitialiser les filtres
            </button>
          </EmptyState>
        ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-[repeat(auto-fill,minmax(170px,1fr))] lg:gap-5">
              {gridItems.map((item) =>
                item.type === 'header' ? (
                  <p
                    key={item.renderKey}
                    id={item.renderKey}
                    className={`col-span-full ${labelClass} border-b border-ink/10 pb-1 mt-2 first:mt-0 scroll-mt-4 lg:scroll-mt-[calc(var(--header-h)+0.5rem)]`}
                  >
                    {item.label}
                  </p>
                ) : (
                  <BookCard
                    key={item.renderKey}
                    book={item.book}
                    selectable={selectionMode}
                    selected={selectedIds.has(item.book.id)}
                    onToggleSelect={toggleSelect}
                    onStartSelection={isMine ? handleStartSelection : undefined}
                  />
                ),
              )}
            </div>
        )}
        </main>
      </div>

      {panelOpen && !wide && hasBooks && (
        <Modal
          label="Filtres"
          onClose={() => setPanelOpen(false)}
          overlayClass="bg-ink/50"
          className="fixed inset-y-0 left-0 w-80 max-w-[85vw] overflow-y-auto overscroll-contain bg-card p-6 shadow-xl"
        >
          <div className="flex items-center justify-between mb-5">
            <p className="font-serif text-xl">Filtres</p>
            <button type="button" onClick={() => setPanelOpen(false)} className={toolbarLinkClass}>
              Fermer
            </button>
          </div>
          {filterPanel}
          <button
            type="button"
            onClick={() => setPanelOpen(false)}
            className={`mt-6 w-full rounded-full px-4 py-2.5 text-sm ${primaryButtonClass}`}
          >
            Voir {filteredBooks.length} livre{filteredBooks.length > 1 ? 's' : ''}
          </button>
        </Modal>
      )}

      {availableLetters && (
        <AlphabetIndex
          availableLetters={availableLetters}
          activeLetter={activeLetter}
          onSelect={scrollToLetter}
        />
      )}

      {selectionMode ? (
        <BulkActionBar
          count={selectedIds.size}
          working={bulkWorking}
          error={bulkError}
          tags={selectedBooksTags}
          publishers={publishers}
          collections={collections}
          series={seriesList}
          universes={universeList}
          onDelete={handleBulkDelete}
          onApplyField={handleBulkApplyField}
          onAddTag={handleBulkAddTag}
          onRemoveTag={handleBulkRemoveTag}
          onCancel={exitSelectionMode}
        />
      ) : (
        isMine && (
          <Link
            to="/books/new"
            aria-label="Ajouter un livre"
            className="sm:hidden fixed bottom-6 right-6 flex items-center justify-center w-14 h-14 rounded-full bg-accent text-on-accent shadow-lg hover:bg-accent/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent"
          >
            <span className="text-3xl leading-none" aria-hidden="true">
              +
            </span>
          </Link>
        )
      )}
    </div>
  )
}
