import { useEffect, useRef, useState } from 'react'
import { useMediaQuery } from './useMediaQuery'

const DURATION = 900

// Nombre qui défile de sa valeur précédente à la nouvelle (de 0 à l'arrivée).
// Sans animation si l'utilisateur préfère en voir moins.
export function useCountUp(value) {
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const [shown, setShown] = useState(0)
  const current = useRef(0)

  useEffect(() => {
    if (reduced) return
    const origin = current.current
    const start = performance.now()
    let frame
    const step = (now) => {
      const t = Math.min(1, (now - start) / DURATION)
      current.current = origin + (value - origin) * (1 - (1 - t) ** 3)
      setShown(current.current)
      if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    // Filet : la valeur exacte s'affiche même si l'onglet est en arrière-plan.
    const timer = setTimeout(() => {
      cancelAnimationFrame(frame)
      current.current = value
      setShown(value)
    }, DURATION + 100)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(timer)
    }
  }, [value, reduced])

  return reduced ? value : shown
}

// Faux au premier rendu, vrai juste après : les barres et l'anneau partent de
// zéro puis grandissent grâce à leur transition CSS.
export function useMounted() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 30)
    return () => clearTimeout(timer)
  }, [])
  return mounted
}
