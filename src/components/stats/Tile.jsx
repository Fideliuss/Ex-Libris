// Bloc du tableau de bord. `order` décale son apparition.
export default function Tile({ order = 0, className = '', children }) {
  return (
    <section
      className={`tile-in flex min-w-0 flex-col justify-between gap-3 rounded-[22px] px-5 py-5 sm:px-6 ${className}`}
      style={{ animationDelay: `${order * 70}ms` }}
    >
      {children}
    </section>
  )
}

export function Kicker({ className = 'text-ink/70', children }) {
  return (
    <h2 className={`text-xs font-semibold uppercase tracking-[0.14em] ${className}`}>{children}</h2>
  )
}
