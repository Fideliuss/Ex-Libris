export const inputClass =
  'w-full rounded-sm border border-ink/20 bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent'

// Comme inputClass, sans le style de placeholder : pour les <select>, qui
// n'en ont pas.
export const selectClass =
  'w-full rounded-sm border border-ink/20 bg-surface px-3 py-2 text-sm text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent'

// Couleur + interaction uniquement (pas de padding/taille/forme, qui varient
// légitimement d'un bouton à l'autre) : à combiner avec les utilitaires de
// mise en forme propres à chaque emplacement, ex.
// `${primaryButtonClass} rounded-sm px-4 py-2 text-sm`.
export const primaryButtonClass =
  'bg-accent text-on-accent font-medium hover:bg-accent/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent disabled:opacity-60'

export const secondaryButtonClass =
  'border border-ink/20 text-ink/70 hover:border-accent hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60'

export const dangerButtonClass =
  'bg-stamp-fill text-white hover:bg-stamp-fill/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-stamp disabled:opacity-60'

export const dangerOutlineButtonClass =
  'border border-stamp/40 text-stamp hover:bg-stamp-fill hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-stamp disabled:opacity-60'

// Bouton d'outil (Filtres, Sélectionner, Fermer...) : pilule discrète avec
// icône. `aria-pressed` le montre enclenché.
export const toolButtonClass =
  'inline-flex items-center gap-2 h-9 shrink-0 rounded-full border border-ink/15 bg-surface px-3.5 text-sm text-ink/80 hover:border-accent hover:text-accent aria-pressed:border-accent aria-pressed:bg-accent/10 aria-pressed:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60'

// Étiquette de section/champ (petites capitales espacées) : Collection,
// BookDetail, Stats, Account...
export const labelClass = 'font-mono text-xs uppercase tracking-widest text-ink/70'

// Carte "fiche" : fond, filet pointillé laiton en haut, ombre légère. À
// combiner avec le padding propre à chaque emplacement, ex.
// `${cardClass} p-6`.
export const cardClass = 'bg-card border-t-4 border-dashed border-brass rounded-sm shadow-sm'

// Petit lien-bouton souligné couleur bibliothèque (Modifier, Valider...).
export const linkButtonClass =
    'text-xs text-accent underline underline-offset-2 hover:text-accent/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-sm'

// Lien "← Retour" sobre, en haut des pages.
export const backLinkClass =
    'text-sm text-ink/70 hover:text-ink underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-sm'

// Variante discrète du lien-bouton (Annuler...).
export const mutedLinkButtonClass =
  'text-xs text-ink/70 underline underline-offset-2 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-sm'
