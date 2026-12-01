import { useMemo, useState } from 'react'
import { Matrix, SingularValueDecomposition } from 'ml-matrix'
import { Line } from '@react-three/drei'
import { Shuffle } from 'lucide-react'
import { Stage } from '@/components/Stage'
import { Arrow, Dots, Label } from '@/components/three'
import { M, Panel, PlayBar, Section, Segmented, SliderRow, Stat, Stats, Swatch } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { add, identity, lerpV, mulMM, mulMV, norm, rng, sub, type Mat, type V3, type Vec } from '@/lib/math'
import { C, pointHue } from '@/lib/palette'

type Act = 'tanh' | 'relu'
const NPTS = 24
const OFF = 2.7
const ACTS: Record<Act, { f: (v: number) => number; df: (v: number) => number }> = {
  tanh: { f: Math.tanh, df: (v) => 1 - Math.tanh(v) ** 2 },
  relu: { f: (v) => Math.max(0, v), df: (v) => +(v > 0) },
}
const sphere = (n: number, r: number): Vec[] =>
  Array.from({ length: n }, (_, i) => {
    const z = 1 - (2 * (i + 0.5)) / n, a = i * Math.PI * (3 - Math.sqrt(5)), s = Math.sqrt(1 - z * z)
    return [r * s * Math.cos(a), r * s * Math.sin(a), r * z]
  })
const spread = (P: Vec[]) => {
  let s = 0
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) s += norm(sub(P[i], P[j]))
  return s
}
const norm2 = (A: Mat) => new SingularValueDecomposition(new Matrix(A)).norm2

function simulate(L: number, sw: number, act: Act, seed: number) {
  const r = rng(seed)
  const { f, df } = ACTS[act]
  const W = Array.from({ length: L }, () => Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => (r.n() * sw) / Math.sqrt(3))))
  const k = 1 / Math.sqrt(L) // residual branch scaling keeps the sum of L branches O(1)
  const plain: Vec[][] = [sphere(NPTS, 1.2)]
  const res: Vec[][] = [sphere(NPTS, 1.2)]
  for (let l = 0; l < L; l++) {
    plain.push(plain[l].map((x) => mulMV(W[l], x).map(f)))
    res.push(res[l].map((x) => add(x, mulMV(W[l], x).map((v) => k * f(v)))))
  }
  // ‖∂x_L / ∂x_ℓ‖₂ for input 0 via backward products of layer Jacobians
  const gp = new Array<number>(L + 1), gr = new Array<number>(L + 1)
  let Jp = identity(3), Jr = identity(3)
  gp[L] = gr[L] = 1
  for (let l = L - 1; l >= 0; l--) {
    const zp = mulMV(W[l], plain[l][0]), zr = mulMV(W[l], res[l][0])
    Jp = mulMM(Jp, W[l].map((row, i) => row.map((w) => df(zp[i]) * w)))
    Jr = mulMM(Jr, W[l].map((row, i) => row.map((w, j) => +(i === j) + k * df(zr[i]) * w)))
    gp[l] = norm2(Jp)
    gr[l] = norm2(Jr)
  }
  return { W, plain, res, gp, gr, k, f }
}

function GradChart({ gp, gr }: { gp: number[]; gr: number[] }) {
  const lg = (v: number) => Math.log10(Math.max(v, 1e-12))
  const [lo, hi] = [Math.min(-3, ...gp.map(lg), ...gr.map(lg)), Math.max(1, ...gp.map(lg), ...gr.map(lg))]
  const W = 300, H = 110, n = gp.length
  const y = (v: number) => H - 4 - ((lg(v) - lo) / (hi - lo)) * (H - 8)
  const pts = (g: number[]) => g.map((v, i) => `${(i / (n - 1)) * (W - 8) + 4},${y(v)}`).join(' ')
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`Gradient norm by layer, log scale: plain ${gp[0].toExponential(1)} versus residual ${gr[0].toExponential(1)} at the first layer`}
      className="w-full border-y border-border"
    >
      <line x1={0} x2={W} y1={y(1)} y2={y(1)} className="stroke-input" strokeDasharray="3 3" />
      <text x={W - 4} y={y(1) - 4} className="fill-muted-foreground" fontSize={12} textAnchor="end">‖J‖ = 1</text>
      <polyline fill="none" stroke={C.neg} strokeWidth={2} points={pts(gp)} />
      <polyline fill="none" stroke={C.green} strokeWidth={2} points={pts(gr)} />
      <text x={4} y={14} className="fill-muted-foreground" fontSize={12}>log₁₀‖∂x_L/∂x_ℓ‖ · layer ℓ →</text>
    </svg>
  )
}

export default function ResNet() {
  const [L, setL] = useState(30)
  const [sw, setSw] = useState(0.9)
  const [act, setAct] = useState<Act>('tanh')
  const [seed, setSeed] = useState(2)
  const [t, setT] = useState(1)
  const sim = useMemo(() => simulate(L, sw, act, seed), [L, sw, act, seed])
  const lf = t * L
  const l0 = Math.min(L - 1, Math.floor(lf)), fr = lf - l0
  const at = (traj: Vec[][]) => traj[l0].map((x, i) => lerpV(x, traj[Math.min(L, l0 + 1)][i], lf >= L ? 1 : fr))
  const towers = [
    { name: 'Plain', traj: sim.plain, off: -OFF, color: C.neg, cur: at(sim.plain), rule: 'x_{\\ell+1} = \\sigma(W_\\ell x_\\ell)' },
    { name: 'Residual', traj: sim.res, off: OFF, color: C.green, cur: at(sim.res), rule: 'x_{\\ell+1} = x_\\ell + F(x_\\ell)' },
  ]
  const shift = (v: Vec, o: number): V3 => [v[0] + o, v[1], v[2]]
  const s0 = spread(sim.plain[0])
  const hue = (i: number) => pointHue(i, NPTS)
  const x = sim.res[l0][0]
  const F = sub(sim.res[l0 + 1][0], x)

  return (
    <>
      <Stage dim={3} camPos={[0, -10, 4.5]} label="3D hidden states of a plain and a residual network, with each input's path through the layers">
        {towers.map((tw) => (
          <group key={tw.name}>
            <Label position={[tw.off, 0, 2.6]} color={tw.color}><M>{`\\text{${tw.name}: }${tw.rule}`}</M></Label>
            <Dots pts={tw.traj[0].map((p) => shift(p, tw.off))} colors={C.faint} r={0.035} opacity={0.5} />
            <Dots pts={tw.cur.map((p) => shift(p, tw.off))} colors={tw.cur.map((_, i) => hue(i))} r={0.075} />
            {tw.traj[0].map((_, i) => {
              const path = [...tw.traj.slice(0, l0 + 1).map((s) => s[i]), tw.cur[i]].map((p) => shift(p, tw.off))
              return path.length > 1 && <Line key={i} points={path} color={hue(i)} lineWidth={1} transparent opacity={0.3} />
            })}
            <mesh position={[tw.off, 0, 0]}>
              <sphereGeometry args={[0.04, 8, 8]} />
              <meshBasicMaterial color={C.guide} />
            </mesh>
          </group>
        ))}
        <Arrow from={[OFF, 0, 0]} to={shift(x, OFF)} color={C.white} width={2.5} head={0.16} label={<M>{'x_\\ell'}</M>} />
        <Arrow from={shift(x, OFF)} to={shift(add(x, F), OFF)} color={C.amber} width={3} head={0.14} label={<M>{'F(x_\\ell)'}</M>} />
        <Arrow from={[-OFF, 0, 0]} to={shift(sim.plain[l0][0], -OFF)} color={C.white} width={2.5} head={0.16} label={<M>{'x_\\ell'}</M>} />
        <Arrow from={[-OFF, 0, 0]} to={shift(sim.plain[l0 + 1][0], -OFF)} color={C.amber} width={3} head={0.14} />
      </Stage>
      <Panel title="Residual Connections" formula="\frac{\partial x_L}{\partial x_\ell} = \prod_{k}\big(I + \tfrac{1}{\sqrt L}D_k W_k\big)\ \text{ vs. }\ \prod_{k} D_k W_k" hint="Each coloured dot is one input vector in a 3D hidden state; trails show its path through the layers">
        <Section title="Network" aside={<Button size="sm" variant="ghost" onClick={() => setSeed(seed + 1)}><Shuffle />Resample W</Button>}>
          <SliderRow label="depth L" value={L} min={2} max={60} step={1} onChange={setL} format={(v) => String(v)} />
          <SliderRow label={<>weight scale <M>{'\\sigma_w'}</M></>} name="Weight scale σw" value={sw} min={0.2} max={3} onChange={setSw} />
          <Segmented label="Activation" value={act} onChange={setAct} options={[{ value: 'tanh', label: 'tanh' }, { value: 'relu', label: 'ReLU' }]} />
        </Section>
        <Section title="Forward pass">
          <PlayBar t={t} onChange={setT} label={`\\ell = ${lf.toFixed(1)}`} name="Layer ℓ" valueText={(v) => `layer ${(v * L).toFixed(1)} of ${L}`} duration={3} />
          <Stats>
            <Stat label={<><Swatch color={C.neg} />plain spread</>}>{((spread(towers[0].cur) / s0) * 100).toFixed(1)}%</Stat>
            <Stat label={<><Swatch color={C.green} />residual spread</>}>{((spread(towers[1].cur) / s0) * 100).toFixed(1)}%</Stat>
          </Stats>
          <p className="text-muted-foreground">
            In the plain stack, repeated <M>{'\\sigma(Wx)'}</M> shrinks every input toward the same point, so the signal collapses and the inputs become indistinguishable. The skip path keeps <M>{'x_\\ell'}</M> and only adds a small correction <M>{'F'}</M>.
          </p>
        </Section>
        <Section title="Backward pass: gradient norms">
          <GradChart gp={sim.gp} gr={sim.gr} />
          <Stats>
            <Stat label={<><Swatch color={C.neg} />plain ‖∂x_L/∂x₀‖</>}>{sim.gp[0].toExponential(1)}</Stat>
            <Stat label={<><Swatch color={C.green} />residual ‖∂x_L/∂x₀‖</>}>{sim.gr[0].toExponential(1)}</Stat>
          </Stats>
          <p className="text-muted-foreground">
            The identity term keeps each layer's Jacobian close to <M>{'I'}</M>, so the product neither vanishes nor explodes and early layers still receive gradient. Spectral norms are computed by SVD.
          </p>
        </Section>
      </Panel>
    </>
  )
}
