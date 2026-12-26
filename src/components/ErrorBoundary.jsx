import { Component } from 'react'
import { useLocation } from 'react-router-dom'
import { primaryButtonClass } from '../lib/ui'

class ErrorBoundaryImpl extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Erreur non gérée :', error, info)
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-svh flex items-center justify-center p-6">
          <div className="max-w-sm w-full bg-card border border-ink/10 rounded-sm shadow-sm p-8 text-center">
            <h1 className="font-serif text-2xl font-semibold mb-2">
              Une erreur est survenue
            </h1>
            <p className="text-sm text-ink/70 mb-4">
              Quelque chose s'est mal passé. Recharge la page pour continuer.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className={`rounded-full px-4 py-2 text-sm ${primaryButtonClass}`}
            >
              Recharger
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// Remonte (donc réinitialise) la boundary à chaque changement de page : une
// erreur sur un écran ne doit pas empêcher de naviguer ailleurs pour s'en
// sortir, seul un rechargement complet le faisait avant.
//
// Monté dans App.jsx, sous les providers (Auth, HouseholdView...) et pas
// autour de <App/> dans main.jsx comme avant : changer la `key` d'un
// composant le démonte et remonte entièrement, lui ET tout ce qu'il
// contient. Au-dessus des providers, ça les remontait aussi à chaque
// navigation — un `useState` censé survivre d'une page à l'autre (la
// sélection du foyer partagé, EXL A.6) repartait alors à zéro à chaque
// clic, sans erreur ni requête réseau pour le trahir (bug réel, long à
// diagnostiquer). Ne jamais remonter cette boundary au-dessus d'un
// provider qui doit tenir sur plusieurs pages.
export default function ErrorBoundary({ children }) {
  const location = useLocation()
  // fiche en volet : la page affichée reste celle de derrière, ne pas la remonter
  const page = location.state?.background?.pathname ?? location.pathname
  return <ErrorBoundaryImpl key={page}>{children}</ErrorBoundaryImpl>
}
