export type Stars = 1 | 2 | 3

/** Most spare-tray screws allowed for three and two stars. The intended solution always earns three. */
export function starTargets(par: number, screws: number): { three: number; two: number } {
  const three = par + Math.max(1, Math.round(screws * 0.07))
  return { three, two: three + Math.max(2, Math.round(screws * 0.12)) }
}

export function starsFor(par: number, screws: number, spares: number): Stars {
  const { three, two } = starTargets(par, screws)
  return spares <= three ? 3 : spares <= two ? 2 : 1
}
