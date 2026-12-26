import { SERIES_DRIVEN_TYPES } from '../lib/bookTypes'
import { hasSpecialEdition } from '../lib/editionTypes'
import { volumeLabel } from '../lib/volumeLabel'
import BookCover from './BookCover'
import StarRating from './StarRating'

// Rendu visuel pur d'un livre dans une grille (couverture, titre ou série,
// auteur, tome, note) : partagé entre BookCard (collection) et l'aperçu live du
// formulaire d'ajout/édition, pour que l'aperçu montre vraiment le résultat.
// L'éditeur, le type et les tags se lisent sur la fiche.
export default function BookCardVisual({ book, selected, children }) {
  // Un manga/comics a quasi toujours le même titre que sa série (juste le
  // tome qui change) : afficher les deux répète la même chose deux fois. On
  // montre la série comme titre principal et le tome en dessous.
  const isSeriesVolume = SERIES_DRIVEN_TYPES.includes(book.type) && book.series
  const volume = volumeLabel(book)
  const seriesLine =
    !isSeriesVolume && book.series ? [book.series, volume].filter(Boolean).join(' · ') : volume
  const special = hasSpecialEdition(book.edition)

  return (
    <>
      <BookCover
        book={book}
        selected={selected}
        volume={isSeriesVolume && !book.is_off_series ? book.series_index : null}
      >
        {children}
      </BookCover>

      <div className="pt-3">
        <p className="font-serif text-[17px] leading-snug line-clamp-2">
          {isSeriesVolume ? book.series : book.title}
        </p>
        {book.author?.length > 0 && (
          <p className="text-[13px] text-ink/70 mt-0.5 truncate">{book.author.join(', ')}</p>
        )}
        {seriesLine && <p className="text-xs text-brass mt-0.5 truncate">{seriesLine}</p>}
        {(book.rating > 0 || special) && (
          <div className="flex items-center justify-between gap-2 mt-1.5">
            {book.rating > 0 && <StarRating value={book.rating} readOnly size="sm" />}
            {special && (
              <span className="ml-auto font-mono text-[10px] uppercase text-brass truncate">
                Éd. spéciale
              </span>
            )}
          </div>
        )}
      </div>
    </>
  )
}
