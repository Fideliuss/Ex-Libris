import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { flushSync } from 'react-dom'

// Nombre de navigations effectuées pendant CETTE session JS (voir
// useTrackSessionNavigation ci-dessous) — contrairement à
// window.history.state.idx (posé par React Router mais stocké par le
// navigateur), qui survit à une pause/reprise de l'app : l'OS peut décharger
// l'onglet pour libérer de la RAM puis le recharger, ce qui redémarre le JS
// à zéro mais laisse l'historique du navigateur intact. useGoBack faisait
// alors confiance à un navigate(-1) qui reculait dans un historique
// "fantôme" d'avant la pause, sans rapport avec la session en cours — deux
// pages qui se renvoient l'une à l'autre via useGoBack pouvaient ainsi
// boucler indéfiniment (bug réel rencontré : fiche livre <-> édition).
// Une variable de module repart forcément à 0 à chaque (re)chargement du
// JS, donc ne peut pas hériter de cet état fantôme.
let sessionNavCount = 0

// À appeler une seule fois, tout en haut de l'arbre (dans <App>, sous
// <BrowserRouter>) : incrémente le compteur à chaque changement de route
// après le montage initial. Le premier montage ne compte jamais — sinon un
// lien partagé ouvert directement sur une fiche livre laisserait croire à
// une session avec de l'historique alors qu'il n'y en a pas.
//
// Le montage initial se reconnaît à la clé de sa location, retenue au premier
// rendu. Un drapeau « premier rendu » remis à zéro par le nettoyage de l'effet
// ne convient pas : ce nettoyage s'exécute aussi à chaque changement de
// location, il rearmait donc le drapeau avant chaque passage et le compteur
// ne montait jamais (« Retour » retombait toujours sur la page de secours).
export function useTrackSessionNavigation() {
  const location = useLocation()
  const initialKey = useRef(location.key)
  useEffect(() => {
    if (location.key === initialKey.current) return
    sessionNavCount += 1
  }, [location])
}

// Un lien "Retour" qui revient à la page précédente (préservant filtres,
// recherche, tri...) au lieu de toujours renvoyer vers une URL fixe qui
// perdrait cet état. Si on arrive directement sur la page (pas d'historique
// dans cette session, ex: lien partagé, ou pause/reprise de l'app), on
// retombe sur `fallback`, en remplaçant l'entrée courante (`replace`) : après
// une reprise, l'historique d'avant la pause n'est pas fiable, et l'empiler
// laisserait un « Retour » ultérieur reculer sur une page périmée.
export function useGoBack(fallback = '/', steps = 1) {
  const navigate = useNavigate()
  return () => {
    if (sessionNavCount > 0) {
      navigate(-steps)
    } else {
      navigate(fallback, { replace: true })
    }
  }
}

// `<Link viewTransition>` only works with React Router's data/framework
// routers — this app uses the plain declarative <BrowserRouter>, where that
// prop is silently ignored. Driving the native View Transitions API
// ourselves works regardless of router mode; flushSync forces the route
// change to apply synchronously so the API captures the right "after" DOM.
//
// `direction` ('forward' | 'back') sets data-transition-direction on <html>,
// which the .volet-in/-out keyframes in index.css read to slide from the
// right (forward, the default) or the left (back).
//
// `replace` (default false) swaps history.pushState for replaceState, so
// hopping between several sibling pages (ex: tome à tome) doesn't stack up
// one entry per hop — only the page you drilled in from stays behind it.
//
// `preload` (optional) should be the same `() => import('../pages/X')` used
// in App.jsx's `lazy()` for the destination route. Since App.jsx routes are
// lazy-loaded, navigating straight into one mid-transition means React
// renders the Suspense fallback first and swaps in the real page a moment
// later — a DOM mutation outside the transition's captured window, which
// makes the browser abort it with "Transition was aborted because of
// invalid state". Awaiting the same import() first (harmless/instant if
// already loaded, since dynamic imports are cached) guarantees the
// destination is ready before the transition starts, so it's a single
// synchronous swap like the API expects.
export async function navigateWithViewTransition(
  navigate,
  to,
  { direction = 'forward', replace = false, preload } = {},
) {
  if (preload) await preload()

  if (!document.startViewTransition) {
    navigate(to, { replace })
    return
  }
  document.documentElement.dataset.transitionDirection = direction
  const transition = document.startViewTransition(() => {
    flushSync(() => navigate(to, { replace }))
  })
  // Le navigateur peut annuler une transition déjà lancée si le DOM change
  // encore juste après (ex: BookDetail affiche un état "chargement" au
  // montage, puis son propre useEffect de fetch le remplace un instant plus
  // tard) — ça ne casse pas la navigation (déjà faite plus haut), seule
  // l'animation ne joue pas cette fois-là. La transition expose trois
  // promesses indépendantes (updateCallbackDone/ready/finished) et n'importe
  // laquelle peut rejeter selon la raison de l'annulation — sans ces catch,
  // ça remonte comme une erreur non gérée en console à chaque fois.
  transition.updateCallbackDone.catch(() => {})
  transition.ready.catch(() => {})
  transition.finished.catch(() => {})
}

// Vrai pour un clic gauche simple : les clics du milieu ou avec modificateur
// (nouvel onglet, nouvelle fenêtre...) doivent rester gérés par le
// navigateur, sans transition ni navigation programmatique.
export function isPlainLeftClick(e) {
  if (e.defaultPrevented || e.button !== 0) return false
  return !(e.metaKey || e.altKey || e.ctrlKey || e.shiftKey)
}
