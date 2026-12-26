// Logo de l'application : trois tranches sur une étagère à équerres, suivies du
// nom. Le dessin prend la couleur d'accent et suit donc le thème. Les icônes de
// public/ (favicon, application installée) reprennent la même géométrie sur
// fond bordeaux : les modifier ensemble.
export default function Logo({ markClass = 'w-8 h-8', textClass = 'text-2xl' }) {
  return (
    <>
      <svg viewBox="13 17 74 74" aria-hidden="true" className={`shrink-0 fill-accent ${markClass}`}>
        <rect x="22" y="20" width="13" height="52" rx="1.5" />
        <rect x="39" y="28" width="13" height="44" rx="1.5" />
        <rect x="64" y="20" width="13" height="52" rx="1.5" transform="rotate(-15 64 72)" />
        <rect x="13" y="72" width="74" height="6" rx="1" />
        <path d="M22 78H35L22 89Z M78 78H65L78 89Z" />
      </svg>
      <span className={`font-serif italic ${textClass}`}>Ex Libris</span>
    </>
  )
}
