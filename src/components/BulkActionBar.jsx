import { useState } from 'react'
import { BOOK_TYPES } from '../lib/bookTypes'
import { STATUS_LABELS } from '../lib/statusLabels'
import { inputClass, dangerOutlineButtonClass, toolButtonClass } from '../lib/ui'
import TagMultiSelect from './TagMultiSelect'
import { CloseIcon } from './Icons'
import SuggestInput from './SuggestInput'
import EditionCheckboxes from './EditionCheckboxes'
import InlineConfirm from './InlineConfirm'

const bulkInputClass =
  'rounded-sm border border-ink/20 bg-surface px-2 py-1.5 text-sm text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent'

// Un seul champ à la fois plutôt qu'un contrôle par champ en permanence :
// avec Éditeur/Collection/Édition/Univers/Date d'achat en plus de
// Statut/Type, une barre avec tout affiché d'un coup serait illisible. Le
// contrôle de valeur change de forme selon le champ choisi (select, texte
// avec suggestions, cases à cocher, date).
const FIELDS = [
  { key: 'status', label: 'Statut', defaultValue: 'to-read' },
  { key: 'type', label: 'Type', defaultValue: 'book' },
  { key: 'publisher', label: 'Éditeur', defaultValue: '' },
  { key: 'collection', label: 'Collection', defaultValue: '' },
  { key: 'series', label: 'Série', defaultValue: '' },
  { key: 'edition', label: 'Édition', defaultValue: [] },
  { key: 'universe', label: 'Univers', defaultValue: '' },
  { key: 'purchase_date', label: "Date d'achat", defaultValue: '' },
]

// Statut/Type ont toujours une valeur (des select, pas de case vide
// possible) : seuls les autres champs peuvent être vidés en masse.
const CLEARABLE_FIELDS = new Set([
  'publisher',
  'collection',
  'series',
  'edition',
  'universe',
  'purchase_date',
])

export default function BulkActionBar({
  count,
  working,
  error,
  tags,
  publishers,
  collections,
  series,
  universes,
  onDelete,
  onApplyField,
  onAddTag,
  onRemoveTag,
  onCancel,
}) {
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [field, setField] = useState('status')
  const [value, setValue] = useState(FIELDS[0].defaultValue)
  const [tagDraft, setTagDraft] = useState('')
  const [tagsToRemove, setTagsToRemove] = useState([])

  const disabled = working || count === 0
  // Champs texte avec suggestions : la liste proposée dépend du champ.
  const suggestionsByField = {
    publisher: publishers,
    collection: collections,
    series,
    universe: universes,
  }

  function handleFieldChange(nextField) {
    setField(nextField)
    setValue(FIELDS.find((f) => f.key === nextField).defaultValue)
  }

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 bg-card border-t border-ink/15 shadow-lg">
      <div className="px-6 lg:px-8 py-4 space-y-3">
        {error && (
          <p role="alert" className="text-sm text-stamp">
            {error}
          </p>
        )}

        {confirmingDelete ? (
          <InlineConfirm
            message={`Supprimer définitivement ${count} livre${count > 1 ? 's' : ''} ?`}
            onCancel={() => setConfirmingDelete(false)}
            onConfirm={onDelete}
            disabled={disabled}
          />
        ) : (
          <>
          <div className="flex flex-wrap items-start gap-2">
            <select
              value={field}
              onChange={(e) => handleFieldChange(e.target.value)}
              aria-label="Champ à modifier"
              className={bulkInputClass}
            >
              {FIELDS.map((f) => (
                <option key={f.key} value={f.key}>
                  {f.label}
                </option>
              ))}
            </select>

            <div className="min-w-[10rem]">
              {field === 'status' && (
                <select
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  aria-label="Nouveau statut"
                  className={bulkInputClass}
                >
                  {Object.entries(STATUS_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              )}
              {field === 'type' && (
                <select
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  aria-label="Nouveau type"
                  className={bulkInputClass}
                >
                  {Object.entries(BOOK_TYPES).map(([v, label]) => (
                    <option key={v} value={v}>
                      {label}
                    </option>
                  ))}
                </select>
              )}
              {suggestionsByField[field] && (
                <SuggestInput
                  value={value}
                  onChange={setValue}
                  suggestions={suggestionsByField[field]}
                  className={inputClass}
                />
              )}
              {field === 'purchase_date' && (
                <input
                  type="date"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  aria-label="Nouvelle date d'achat"
                  className={bulkInputClass}
                />
              )}
              {field === 'edition' && (
                <EditionCheckboxes value={value} onChange={setValue} />
              )}
            </div>

            <button
              type="button"
              onClick={() => onApplyField(field, value)}
              disabled={disabled}
              className="text-sm px-3.5 py-1.5 rounded-full border border-accent text-accent hover:bg-accent hover:text-on-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60"
            >
              Appliquer
            </button>

            {CLEARABLE_FIELDS.has(field) && (
              <button
                type="button"
                onClick={() => onApplyField(field, field === 'edition' ? [] : '')}
                disabled={disabled}
                title="Vider ce champ sur les livres sélectionnés"
                className={`text-sm px-3 py-1.5 rounded-full ${dangerOutlineButtonClass}`}
              >
                Retirer
              </button>
            )}

            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              disabled={disabled}
              className={`text-sm px-3 py-1.5 rounded-full ${dangerOutlineButtonClass}`}
            >
              Supprimer
            </button>

            <button
              type="button"
              onClick={onCancel}
              className={`ml-auto ${toolButtonClass}`}
            >
              <CloseIcon />
              Fermer
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-ink/10 pt-3">
            <input
              type="text"
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              placeholder="Ajouter un tag…"
              aria-label="Tag à ajouter"
              className="rounded-sm border border-ink/20 bg-surface px-2 py-1.5 text-sm w-36 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            />
            <button
              type="button"
              onClick={() => {
                onAddTag(tagDraft)
                setTagDraft('')
              }}
              disabled={disabled || !tagDraft.trim()}
              className="text-sm px-3.5 py-1.5 rounded-full border border-accent text-accent hover:bg-accent hover:text-on-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60"
            >
              Ajouter le tag
            </button>
          </div>

          {tags?.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <TagMultiSelect
                tags={tags}
                selected={tagsToRemove}
                onChange={setTagsToRemove}
                label="Retirer :"
              />
              <button
                type="button"
                onClick={() => {
                  onRemoveTag(tagsToRemove)
                  setTagsToRemove([])
                }}
                disabled={disabled || tagsToRemove.length === 0}
                className={`text-sm px-3 py-1.5 rounded-full ${dangerOutlineButtonClass}`}
              >
                Retirer le{tagsToRemove.length > 1 ? 's' : ''} tag{tagsToRemove.length > 1 ? 's' : ''}
              </button>
            </div>
          )}
          </>
        )}
      </div>
    </div>
  )
}
