import { createContext, useContext } from 'react'

// Identifiant du livre ouvert dans le volet, ou null. La page située derrière
// le volet voit toujours sa propre adresse : c'est par ce contexte qu'elle
// sait quel livre entourer.
export const OpenBookContext = createContext(null)

export function useOpenBookId() {
  return useContext(OpenBookContext)
}
