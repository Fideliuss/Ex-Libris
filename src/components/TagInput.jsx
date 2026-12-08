import { useRef, useState } from 'react'

// Un appui sur une puce ou une suggestion ne doit pas faire perdre le focus au
// champ : sinon la validation à la sortie ajouterait le texte partiel en tag.
function keepFocus(e) {
  e.preventDefault()
}

export default function TagInput({
  value,
  onChange,
  suggestions = [],
  placeholder = 'Ajouter un tag, Entrée pour valider',
}) {
  const [draft, setDraft] = useState('')
  const inputRef = useRef(null)
  const containerRef = useRef(null)

  const availableSuggestions = suggestions.filter(
    (tag) =>
      draft.length > 0 &&
      !value.includes(tag) &&
      tag.toLowerCase().includes(draft.toLowerCase()),
  )

  // Accepte un ou plusieurs noms séparés par une virgule ou un saut de ligne
  // (clavier de smartphone, collage). Les doublons sont ignorés.
  function addTag(raw) {
    const names = raw
      .split(/[,\n]/)
      .map((name) => name.trim())
      .filter((name, i, all) => name && !value.includes(name) && all.indexOf(name) === i)
    setDraft('')
    if (names.length > 0) onChange([...value, ...names])
  }

  function removeTag(tag) {
    onChange(value.filter((t) => t !== tag))
  }

  // Cliquer le texte d'une puce (pas sa croix) la retire et recharge son
  // contenu dans le champ, prêt à être corrigé et revalidé — pour éviter
  // d'avoir à la supprimer puis retaper tout le nom pour corriger une faute.
  function editTag(tag) {
    setDraft(tag)
    onChange(value.filter((t) => t !== tag))
    inputRef.current?.focus()
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      addTag(draft)
    } else if (e.key === 'Backspace' && draft === '' && value.length > 0) {
      removeTag(value[value.length - 1])
    }
  }

  // Sur beaucoup de claviers de smartphone, la touche Entrée ou la virgule
  // n'envoie pas de `key` exploitable (« Unidentified » pendant la saisie
  // assistée) : on les repère donc aussi dans le texte saisi.
  function handleChange(e) {
    const next = e.target.value
    if (/[,\n]/.test(next)) addTag(next)
    else setDraft(next)
  }

  // Quitter le champ (touche « Suivant », toucher ailleurs) valide ce qui est
  // tapé, au lieu de le perdre. Pas de validation si le focus passe à une
  // puce ou à une suggestion de ce composant : ces boutons s'en chargent.
  function handleBlur(e) {
    if (containerRef.current?.contains(e.relatedTarget)) return
    addTag(draft)
  }

  return (
    <div ref={containerRef}>
      <div className="flex flex-wrap items-center gap-2 w-full rounded-sm border border-ink/20 bg-surface px-3 py-2 focus-within:ring-2 focus-within:ring-library">
        {value.map((tag) => (
          <span
            key={tag}
            onMouseDown={keepFocus}
            className="inline-flex items-center gap-1 border border-library/40 text-ink text-sm px-2 py-1 rounded-full"
          >
            <button
              type="button"
              onClick={() => editTag(tag)}
              className="hover:underline focus:outline-none"
              aria-label={`Modifier ${tag}`}
              title="Modifier"
            >
              {tag}
            </button>
            <button
              type="button"
              onClick={() => removeTag(tag)}
              className="text-ink/50 hover:text-stamp focus:outline-none"
              aria-label={`Retirer ${tag}`}
            >
              ×
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          type="text"
          value={draft}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          enterKeyHint="done"
          placeholder={value.length === 0 ? placeholder : ''}
          className="flex-1 min-w-[8ch] text-sm outline-none bg-transparent py-0.5"
        />
      </div>
      {availableSuggestions.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-1.5" onMouseDown={keepFocus}>
          {availableSuggestions.slice(0, 6).map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => addTag(tag)}
              className="text-xs px-2 py-1 rounded-full border border-brass/40 text-brass hover:bg-brass-fill hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-brass"
            >
              {tag}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
