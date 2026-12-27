import LoadingScreen from './LoadingScreen'

// Coque des pages qui montrent la bibliothèque d'un membre du foyer
// (Statistiques, Succès) : titre, puis l'échelle chargement, erreur, vide,
// contenu. `emptyMessage` vaut null tant qu'il y a des livres à montrer. Le
// sélecteur de foyer vit dans la barre du haut (AppShell). `wide` donne toute
// la largeur à la page, dont le contenu place alors lui-même son titre.
export default function HouseholdPage({ title, wide, loading, error, emptyMessage, children }) {
  const hasContent = !loading && !error && !emptyMessage
  return (
    <div className={wide ? 'min-h-[calc(100vh-var(--header-h))] bg-tile-page p-4 sm:p-6 lg:px-8' : 'p-6'}>
      <div className={wide ? 'mx-auto max-w-[1560px]' : 'max-w-3xl mx-auto'}>
        {!(wide && hasContent) && (
          <h1 className="font-serif text-2xl font-semibold mb-6">{title}</h1>
        )}

        {loading ? (
          <LoadingScreen fullScreen={false} />
        ) : error ? (
          <p role="alert" className="text-sm text-stamp text-center py-16">
            Erreur : {error}
          </p>
        ) : emptyMessage ? (
          <p className="text-sm text-ink/70 text-center py-16">{emptyMessage}</p>
        ) : (
          children
        )}
      </div>
    </div>
  )
}
