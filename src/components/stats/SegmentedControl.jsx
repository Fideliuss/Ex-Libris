import { useLayoutEffect, useRef, useState } from 'react'

// Boutons accolés avec un curseur qui glisse sous le choix actif.
export default function SegmentedControl({
  options,
  value,
  onChange,
  ariaLabel,
  tone = 'ink',
  small = false,
}) {
  const box = useRef(null)
  const [cursor, setCursor] = useState(null)

  useLayoutEffect(() => {
    const element = box.current
    const measure = () => {
      const active = element.querySelector('[aria-pressed="true"]')
      if (active) setCursor({ left: active.offsetLeft, width: active.offsetWidth })
    }
    measure()
    // la largeur change quand la police finit de charger
    const observer = new ResizeObserver(measure)
    element.querySelectorAll('button').forEach((button) => observer.observe(button))
    return () => observer.disconnect()
  }, [value, options])

  const height = small ? 'h-6 px-3 text-xs' : 'h-8 px-2 text-xs sm:px-3.5 sm:text-[13px]'
  // l'encre s'éclaircit en mode sombre : le texte du curseur suit le fond
  const [cursorClass, activeClass] =
    tone === 'accent' ? ['bg-accent', 'text-on-accent'] : ['bg-ink', 'text-paper']

  return (
    <div
      ref={box}
      role="group"
      aria-label={ariaLabel}
      className="no-scrollbar relative inline-flex max-w-full shrink-0 gap-0.5 overflow-x-auto rounded-full border border-ink/15 bg-card p-[3px]"
    >
      {cursor && (
        <span
          aria-hidden="true"
          className={`absolute top-[3px] rounded-full motion-safe:transition-all motion-safe:duration-300 ${small ? 'h-6' : 'h-8'} ${cursorClass}`}
          style={cursor}
        />
      )}
      {options.map((option) => {
        const active = option.key === value
        return (
          <button
            key={option.key}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.key)}
            className={`relative z-10 whitespace-nowrap rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent ${height} ${
              active ? `font-semibold ${activeClass}` : 'text-ink/70 hover:text-ink'
            }`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
