// Mouvement de l'étagère d'un tome à l'autre : le livre choisi monte, se
// retourne et vient au milieu, l'ancien repart se ranger par la tranche.
//
// La fiche est reconstruite à chaque livre : avant de changer, on garde une
// photo de l'étagère (positions et copies des éléments, `rememberShelf`) ; la
// nouvelle étagère s'en sert pour partir de là (`playShelfArrival`). Les deux
// livres qui bougent sont des copies en 3D, posées le temps du mouvement
// par-dessus les vrais, masqués.

const DURATION = 750
// au-delà, la photo ne correspond plus à la navigation en cours
const FRESH = 500
// hauteur dont le livre se soulève ; au-delà il serait coupé en haut de fiche
const LIFT = 26

let departure = null

function rectIn(element, row) {
  const a = element.getBoundingClientRect()
  const b = row.getBoundingClientRect()
  return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }
}

export function rememberShelf(toId) {
  departure = null
  const row = document.querySelector('[data-shelf-row]')
  if (!row) return
  const items = new Map()
  row.querySelectorAll('[data-shelf]').forEach((element) => {
    items.set(element.dataset.shelf, {
      rect: rectIn(element, row),
      node: element.cloneNode(true),
      current: element.hasAttribute('data-current'),
    })
  })
  // un livre absent de l'étagère (autre série) : rien à animer
  if (items.has(toId)) departure = { toId, items, at: performance.now() }
}

// La photo n'est pas effacée à la lecture : en développement, React monte les
// effets deux fois de suite, et la seconde doit la retrouver.
export function shelfArrival(toId) {
  const fresh = departure?.toId === toId && performance.now() - departure.at < FRESH
  return fresh ? departure : null
}

// Livre en volume : la couverture de face, la tranche sur son côté gauche.
function makeBook(cover, coverRect, spine, spineRect) {
  const box = document.createElement('div')
  box.style.cssText = `position:absolute;left:0;top:0;width:${coverRect.w}px;height:${coverRect.h}px;transform-style:preserve-3d`
  const depth = spineRect.w

  const front = cover.cloneNode(true)
  front.style.cssText = `position:absolute;left:0;bottom:0;width:100%;margin:0;backface-visibility:hidden;transform:translateZ(${depth / 2}px)`
  front.querySelectorAll('img').forEach((img) => {
    img.loading = 'eager'
  })

  const side = spine.cloneNode(true)
  side.style.cssText = `position:absolute;left:${(coverRect.w - depth) / 2}px;bottom:0;margin:0;backface-visibility:hidden;transition:none;transform:rotateY(-90deg) translateZ(${coverRect.w / 2}px)`

  for (const face of [front, side]) {
    face.removeAttribute('data-shelf')
    face.removeAttribute('data-current')
    box.append(face)
  }

  // les deux poses, calées sur le bas du livre ; `lift` le soulève
  const pose = (rect, turned, lift) => {
    const left = rect.x + rect.w / 2 - coverRect.w / 2
    const top = rect.y + rect.h - coverRect.h - lift
    const z = turned ? coverRect.w / 2 : depth / 2
    return `translate(${left}px, ${top}px) perspective(900px) translateZ(${-z}px) rotateY(${turned ? 90 : 0}deg)`
  }
  return {
    box,
    faceOn: (rect) => pose(rect, false, 0),
    shelved: (rect, lift = 0) => pose(rect, true, lift),
  }
}

// Joue le mouvement vers le livre `toId`. Rend de quoi l'interrompre.
export function playShelfArrival(row, toId) {
  const from = shelfArrival(toId)
  if (!from || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  const elements = new Map()
  row.querySelectorAll('[data-shelf]').forEach((el) => elements.set(el.dataset.shelf, el))
  const [fromId, old] = [...from.items].find(([, item]) => item.current) ?? []
  const arriving = elements.get(toId)
  if (!old || !arriving || fromId === toId) return

  const layer = document.createElement('div')
  layer.setAttribute('aria-hidden', 'true')
  layer.inert = true
  // coupé sur les côtés (livre venu de hors champ), libre en hauteur
  layer.style.cssText = 'position:absolute;inset:0;z-index:10;pointer-events:none;overflow-x:clip'
  row.parentElement.append(layer)

  const animations = []
  const hidden = []
  const options = { duration: DURATION, easing: 'cubic-bezier(0.3, 0.7, 0.2, 1)', fill: 'both' }
  const move = (element, frames) => animations.push(element.animate(frames, options))
  const hide = (element) => {
    element.style.visibility = 'hidden'
    hidden.push(element)
  }

  // le livre choisi : soulevé de sa place, puis tourné vers nous au milieu
  const spine = from.items.get(toId)
  const target = rectIn(arriving, row)
  const incoming = makeBook(arriving, target, spine.node, spine.rect)
  layer.append(incoming.box)
  hide(arriving)
  move(incoming.box, [
    { transform: incoming.shelved(spine.rect) },
    { transform: incoming.shelved(spine.rect, LIFT), offset: 0.3 },
    { transform: incoming.faceOn(target) },
  ])

  // l'ancien : il pivote, passe au-dessus de sa place et s'y range
  const slot = elements.get(fromId)
  if (slot) {
    const place = rectIn(slot, row)
    const outgoing = makeBook(old.node, old.rect, slot, place)
    layer.prepend(outgoing.box)
    hide(slot)
    move(outgoing.box, [
      { transform: outgoing.faceOn(old.rect) },
      { transform: outgoing.shelved(place, LIFT), offset: 0.6 },
      { transform: outgoing.shelved(place) },
    ])
  }

  // le reste de la rangée glisse jusqu'à sa nouvelle place
  for (const [key, element] of elements) {
    const before = from.items.get(key)
    if (!before || key === toId || key === fromId) continue
    const shift = before.rect.x - rectIn(element, row).x
    if (Math.abs(shift) > 1) {
      move(element, [{ transform: `translateX(${shift}px)` }, { transform: 'none' }])
    }
  }

  const finish = () => {
    animations.forEach((a) => a.cancel())
    hidden.forEach((el) => {
      el.style.visibility = ''
    })
    layer.remove()
  }
  Promise.all(animations.map((a) => a.finished)).then(finish, () => {})
  return finish
}
