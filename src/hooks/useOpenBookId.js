import { createContext, useContext } from 'react'
import { useLocation } from 'react-router-dom'

// État du volet, pour la page située derrière, qui voit toujours sa propre
// adresse : `open`, le livre affiché (`bookId`, à entourer) et `depth`, le
// nombre d'entrées d'historique que le volet a empilées en plus de la première.
export const DrawerContext = createContext({ open: false, bookId: null, depth: 0 })

export function useDrawer() {
  return useContext(DrawerContext)
}

export function useOpenBookId() {
  return useContext(DrawerContext).bookId
}

// Propriétés d'un <Link> qui ouvre son adresse en volet, au-dessus de la page
// affichée. Un volet déjà ouvert est remplacé.
export function useDrawerLink() {
  const location = useLocation()
  const { open, depth } = useDrawer()
  return { replace: open, state: { background: location, depth } }
}
