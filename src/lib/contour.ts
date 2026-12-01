export interface Grid {
  vals: Float64Array
  n: number
  x0: number
  x1: number
  y0: number
  y1: number
}

/** Sample f on an (n+1)×(n+1) lattice over [x0,x1]×[y0,y1]. */
export function sampleGrid(f: (x: number, y: number) => number, x0: number, x1: number, y0: number, y1: number, n = 64): Grid {
  const vals = new Float64Array((n + 1) * (n + 1))
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) vals[j * (n + 1) + i] = f(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * j) / n)
  return { vals, n, x0, x1, y0, y1 }
}

/** Marching squares: iso-line segments for level c, as flat [x,y,z, x,y,z, ...] pairs at height z. */
export function isoLines(g: Grid, c: number, z = 0): number[] {
  const { vals, n, x0, x1, y0, y1 } = g
  const dx = (x1 - x0) / n
  const dy = (y1 - y0) / n
  const out: number[] = []
  const v = (i: number, j: number) => vals[j * (n + 1) + i] - c
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const a = v(i, j), b = v(i + 1, j), cc = v(i + 1, j + 1), d = v(i, j + 1)
      const pts: number[] = []
      const X = x0 + i * dx, Y = y0 + j * dy
      if (a * b < 0) pts.push(X + (dx * a) / (a - b), Y)
      if (b * cc < 0) pts.push(X + dx, Y + (dy * b) / (b - cc))
      if (d * cc < 0) pts.push(X + (dx * d) / (d - cc), Y + dy)
      if (a * d < 0) pts.push(X, Y + (dy * a) / (a - d))
      for (let k = 0; k + 3 < pts.length; k += 4) out.push(pts[k], pts[k + 1], z, pts[k + 2], pts[k + 3], z)
    }
  return out
}
