import { useMemo, useState } from 'react'
import {
  convertTagToCollection,
  renameCollection,
  renamePublisher,
  renameSeries,
} from '../../lib/books'
import { countBy, tagStatistics } from '../../lib/stats'
import { describeError } from '../../lib/errors'
import { linkButtonClass } from '../../lib/ui'
import Tile from './Tile'
import CountBar from './CountBar'
import PaginatedList from './PaginatedList'
import RenameableStatRow from './RenameableStatRow'

const RENAMEABLE = [
  {
    key: 'publisher',
    title: 'Par éditeur',
    empty: "Aucun éditeur renseigné pour l'instant.",
    colorClass: 'bg-brass',
    rename: renamePublisher,
  },
  {
    key: 'collection',
    title: 'Par collection',
    empty: "Aucune collection renseignée pour l'instant.",
    colorClass: 'bg-wishlist',
    rename: renameCollection,
  },
  {
    key: 'series',
    title: 'Par série',
    empty: "Aucune série renseignée pour l'instant.",
    colorClass: 'bg-reading',
    rename: renameSeries,
  },
]

function Card({ order, title, children }) {
  return (
    <Tile order={order} className="!justify-start bg-card">
      <h2 className="font-serif text-xl">{title}</h2>
      {children}
    </Tile>
  )
}

export default function Rankings({ books, isMine, refresh }) {
  const [convertingTag, setConvertingTag] = useState(null)
  const [convertError, setConvertError] = useState(null)
  const tags = useMemo(() => tagStatistics(books), [books])
  const lists = useMemo(
    () => RENAMEABLE.map((list) => ({ ...list, entries: countBy(books, list.key, 'name') })),
    [books],
  )

  async function handleConvertTag(tag) {
    setConvertingTag(tag)
    setConvertError(null)
    try {
      await convertTagToCollection(tag)
      await refresh()
    } catch (err) {
      setConvertError(describeError(err))
    } finally {
      setConvertingTag(null)
    }
  }

  return (
    <div className="grid items-start gap-3.5 md:grid-cols-2">
      <Card order={0} title="Par tag">
        {isMine && (
          <p className="text-xs text-ink/70">
            Un tag qui est en fait un nom de collection éditeur (ex : « folio sf ») ? Clique
            « → Collection » pour le déplacer sur tous les livres concernés.
          </p>
        )}
        {convertError && (
          <p role="alert" className="text-sm text-stamp">
            {convertError}
          </p>
        )}
        {tags.length === 0 ? (
          <p className="text-sm text-ink/70">Aucun tag pour l'instant.</p>
        ) : (
          <PaginatedList items={tags}>
            {(entry) => (
              <li key={entry.tag}>
                <div className="mb-1 flex items-baseline justify-between gap-2">
                  <span className="truncate text-sm">{entry.tag}</span>
                  <span className="shrink-0 font-mono text-xs text-ink/70">
                    {entry.count}
                    {entry.avgRating != null && ` · ★ ${entry.avgRating.toFixed(1)}`}
                  </span>
                </div>
                <CountBar count={entry.count} max={tags[0].count} />
                {isMine && (
                  <button
                    type="button"
                    onClick={() => handleConvertTag(entry.tag)}
                    disabled={convertingTag === entry.tag}
                    className={`mt-1 ${linkButtonClass} disabled:opacity-60`}
                  >
                    {convertingTag === entry.tag ? 'Déplacement…' : '→ Collection'}
                  </button>
                )}
              </li>
            )}
          </PaginatedList>
        )}
      </Card>

      {lists.map((list, i) => (
        <Card key={list.key} order={i + 1} title={list.title}>
          {list.entries.length === 0 ? (
            <p className="text-sm text-ink/70">{list.empty}</p>
          ) : (
            <PaginatedList items={list.entries}>
              {(entry) => (
                <RenameableStatRow
                  key={entry.name}
                  name={entry.name}
                  count={entry.count}
                  max={list.entries[0].count}
                  colorClass={list.colorClass}
                  existingNames={list.entries.map((e) => e.name)}
                  onRename={list.rename}
                  isMine={isMine}
                  onRenamed={refresh}
                />
              )}
            </PaginatedList>
          )}
        </Card>
      ))}
    </div>
  )
}
