import { derivative, parse } from 'mathjs'

export const slideExpression = '2*x^2 + 2*x*y + 2*y^2'

export function compile(expr: string) {
  const node = parse(expr)
  const dx = derivative(node, 'x')
  const dy = derivative(node, 'y')
  const [f, fx, fy] = [node, dx, dy].map((n) => {
    const c = n.compile()
    return (x: number, y: number) => Number(c.evaluate({ x, y }))
  })
  if (!Number.isFinite(f(0.31, 0.27))) throw new Error('f must be a real function of x and y') // not shown; the panel shows a translated message
  return { f, fx, fy, tex: { f: node.toTex(), dx: dx.toTex(), dy: dy.toTex() } }
}
