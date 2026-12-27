export default function TagMultiSelect({ tags, selected, onChange, label }) {
  function toggle(tag) {
    onChange(
      selected.includes(tag)
        ? selected.filter((t) => t !== tag)
        : [...selected, tag],
    )
  }

  if (tags.length === 0) return null

  return (
    <div className="flex flex-wrap gap-1.5 items-center">
      {label && <span className="text-xs text-ink/70 shrink-0">{label}</span>}
      {tags.map((tag) => (
        <button
          key={tag}
          type="button"
          onClick={() => toggle(tag)}
          aria-pressed={selected.includes(tag)}
          className={`text-xs px-2 py-1 rounded-full border focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            selected.includes(tag)
              ? 'bg-accent text-on-accent border-accent'
              : 'border-ink/20 text-ink/70 hover:border-accent hover:text-accent'
          }`}
        >
          {tag}
        </button>
      ))}
    </div>
  )
}
