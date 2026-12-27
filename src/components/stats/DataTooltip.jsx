import { useState } from 'react'

// Infobulle commune à tous les graphiques : elle lit l'attribut data-tip de
// l'élément survolé ou atteint au clavier.
export default function DataTooltip({ children }) {
  const [tip, setTip] = useState(null)

  function show(target, x, y) {
    const element = target.closest('[data-tip]')
    if (!element) return setTip(null)
    setTip({
      text: element.dataset.tip,
      left: Math.min(x + 12, window.innerWidth - 232),
      bottom: window.innerHeight - y + 12,
    })
  }

  return (
    <div
      onPointerMove={(e) => show(e.target, e.clientX, e.clientY)}
      onPointerLeave={() => setTip(null)}
      onFocus={(e) => {
        const box = e.target.getBoundingClientRect()
        show(e.target, box.left, box.top)
      }}
      onBlur={() => setTip(null)}
    >
      {children}
      {tip && (
        <div
          role="tooltip"
          className="pointer-events-none fixed z-50 max-w-[220px] whitespace-pre-line rounded-lg bg-ink-fill px-2.5 py-1.5 text-xs leading-relaxed text-white shadow-lg"
          style={{ left: tip.left, bottom: tip.bottom }}
        >
          {tip.text}
        </div>
      )}
    </div>
  )
}
