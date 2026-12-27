import { BOOK_TYPES } from '../lib/bookTypes'
import { STATUS_BADGE_CLASS, STATUS_LABELS, STATUS_ORDER } from '../lib/statusLabels'
import { selectClass, labelClass } from '../lib/ui'
import TagMultiSelect from './TagMultiSelect'

// La wishlist a son propre onglet : elle n'est pas un statut à filtrer ici.
const SHELF_STATUSES = STATUS_ORDER.filter((key) => key !== 'wishlist')

// Contenu des filtres de la collection : colonne de gauche sur grand écran,
// panneau en dessous. La recherche vit à part, au-dessus de la grille.
export default function CollectionFilters({
  showStatus,
  status,
  onStatusChange,
  statusCounts,
  type,
  onTypeChange,
  typeCounts,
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
  hasActiveFilters,
  onReset,
}) {
  const types = Object.entries(BOOK_TYPES).filter(([key]) => typeCounts[key] || type === key)

  return (
    <div className="space-y-6">
      {showStatus && (
        <FilterSection label="Statut">
          {SHELF_STATUSES.map((key) => (
            <FilterRow
              key={key}
              label={STATUS_LABELS[key]}
              count={statusCounts[key] ?? 0}
              swatchClass={STATUS_BADGE_CLASS[key]}
              active={status === key}
              onClick={() => onStatusChange(status === key ? '' : key)}
            />
          ))}
        </FilterSection>
      )}

      {types.length > 0 && (
        <FilterSection label="Type">
          {types.map(([key, label]) => (
            <FilterRow
              key={key}
              label={label}
              count={typeCounts[key] ?? 0}
              active={type === key}
              onClick={() => onTypeChange(type === key ? '' : key)}
            />
          ))}
        </FilterSection>
      )}

      <FilterSection label="Affiner">
        <div className="space-y-3">
          <FilterSelect label="Auteur" all="Tous les auteurs" value={author} options={authors} onChange={onAuthorChange} />
          <FilterSelect label="Série" all="Toutes les séries" value={series} options={seriesList} onChange={onSeriesChange} />
          <FilterSelect label="Éditeur" all="Tous les éditeurs" value={publisher} options={publishers} onChange={onPublisherChange} />
          <FilterSelect label="Collection" all="Toutes les collections" value={collection} options={collections} onChange={onCollectionChange} />
          <FilterSelect label="Édition" all="Toutes les éditions" value={edition} options={editions} onChange={onEditionChange} />
          {universeList.length > 0 && (
            <FilterSelect label="Univers" all="Tous les univers" value={universe} options={universeList} onChange={onUniverseChange} />
          )}
        </div>
      </FilterSection>

      {tags.length > 0 && (
        <FilterSection label="Tags">
          <TagMultiSelect tags={tags} selected={selectedTags} onChange={onSelectedTagsChange} />
        </FilterSection>
      )}

      {hasActiveFilters && (
        <button
          type="button"
          onClick={onReset}
          className="text-sm text-ink/70 hover:text-stamp underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-sm"
        >
          Réinitialiser les filtres
        </button>
      )}
    </div>
  )
}

function FilterSection({ label, children }) {
  return (
    <div>
      <p className={`${labelClass} mb-2`}>{label}</p>
      {children}
    </div>
  )
}

// Ligne à choix unique, avec le nombre de livres. `swatchClass` sert de légende
// aux couleurs de statut des couvertures.
function FilterRow({ label, count, swatchClass, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`-mx-2 flex h-8 w-[calc(100%+1rem)] items-center justify-between gap-2 rounded-md px-2 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
        active ? 'bg-accent/10 text-ink font-medium' : 'text-ink/80 hover:bg-ink/5'
      }`}
    >
      <span className="flex items-center gap-2">
        {swatchClass && <span aria-hidden="true" className={`w-2 h-2 rounded-[2px] ${swatchClass}`} />}
        {label}
      </span>
      <span className="font-mono text-xs text-ink/70">{count}</span>
    </button>
  )
}

function FilterSelect({ label, all, value, options, onChange }) {
  return (
    <label className="block text-xs text-ink/70">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)} className={`${selectClass} mt-1`}>
        <option value="">{all}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  )
}
