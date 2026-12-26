import { useState } from 'react'
import { BOOK_TYPES } from '../lib/bookTypes'
import { inputClass, selectClass, secondaryButtonClass, labelClass } from '../lib/ui'
import TagMultiSelect from './TagMultiSelect'

export default function CollectionFilters({
  search,
  onSearchChange,
  selectedTags,
  onSelectedTagsChange,
  tags,
  publisher,
  onPublisherChange,
  publishers,
  author,
  onAuthorChange,
  authors,
  collection,
  onCollectionChange,
  collections,
  edition,
  onEditionChange,
  editions,
  series,
  onSeriesChange,
  seriesList,
  universe,
  onUniverseChange,
  universeList,
  type,
  onTypeChange,
  status,
  hasActiveFilters,
  onReset,
}) {
  const activeCount =
    [publisher, author, collection, edition, series, universe, type, status].filter(
      Boolean,
    ).length + (selectedTags.length > 0 ? 1 : 0)
  const [expanded, setExpanded] = useState(() => hasActiveFilters)

  return (
    <div className="mb-6 space-y-3">
      <input
        type="search"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder="Rechercher par titre, auteur ou ISBN…"
        aria-label="Rechercher par titre, auteur ou ISBN"
        className={inputClass}
      />

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          aria-expanded={expanded}
          className={`rounded-full px-3 py-2 text-sm ${secondaryButtonClass}`}
        >
          Filtres{activeCount > 0 && ` (${activeCount})`}{' '}
          <span aria-hidden="true">{expanded ? '▴' : '▾'}</span>
        </button>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="text-sm text-ink/70 hover:text-stamp underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-sm"
          >
            Réinitialiser
          </button>
        )}
      </div>

      {expanded && (
        <div className="space-y-4 border-t border-ink/10 pt-4">
          {tags.length > 0 && (
            <TagMultiSelect
              tags={tags}
              selected={selectedTags}
              onChange={onSelectedTagsChange}
              label="Tags :"
            />
          )}

          <FilterSection label="Catégorisation">
            <select
              value={publisher}
              onChange={(e) => onPublisherChange(e.target.value)}
              aria-label="Filtrer par éditeur"
              className={selectClass}
            >
              <option value="">Tous les éditeurs</option>
              {publishers.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              value={author}
              onChange={(e) => onAuthorChange(e.target.value)}
              aria-label="Filtrer par auteur"
              className={selectClass}
            >
              <option value="">Tous les auteurs</option>
              {authors.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>

            <select
              value={collection}
              onChange={(e) => onCollectionChange(e.target.value)}
              aria-label="Filtrer par collection"
              className={selectClass}
            >
              <option value="">Toutes les collections</option>
              {collections.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={edition}
              onChange={(e) => onEditionChange(e.target.value)}
              aria-label="Filtrer par édition"
              className={selectClass}
            >
              <option value="">Toutes les éditions</option>
              {editions.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </select>

            <select
              value={series}
              onChange={(e) => onSeriesChange(e.target.value)}
              aria-label="Filtrer par série"
              className={selectClass}
            >
              <option value="">Toutes les séries</option>
              {seriesList.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            {universeList.length > 0 && (
              <select
                value={universe}
                onChange={(e) => onUniverseChange(e.target.value)}
                aria-label="Filtrer par univers"
                className={selectClass}
              >
                <option value="">Tous les univers</option>
                {universeList.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            )}
          </FilterSection>

          <FilterSection label="Type">
            <select
              value={type}
              onChange={(e) => onTypeChange(e.target.value)}
              aria-label="Filtrer par type"
              className={selectClass}
            >
              <option value="">Tous les types</option>
              {Object.entries(BOOK_TYPES).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </FilterSection>
        </div>
      )}
    </div>
  )
}

function FilterSection({ label, children }) {
  return (
    <div>
      <p className={`${labelClass} mb-2`}>{label}</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{children}</div>
    </div>
  )
}
