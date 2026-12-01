import { useEffect, useMemo, useRef, useState } from 'react'
import { Line } from '@react-three/drei'
import { Stage } from '@/components/Stage'
import { Arrow, Axes, Label } from '@/components/three'
import { M, Panel, Section, SliderRow, Stat, Stats, Toggle } from '@/components/controls'
import { add, dot, fmt, lerp, mulMV, rng, scale, to3, type Mat, type V3, type Vec } from '@/lib/math'
import { C, tint } from '@/lib/palette'
import { useReducedMotion } from '@/lib/a11y'

// Hand-placed 3D "embeddings": nouns, places, verbs, adjectives and function words form loose clusters.
const VOCAB: Record<string, V3> = {
  cat: [2.0, 1.2, 0.6], dog: [2.2, 0.8, 0.4], bird: [1.7, 1.6, 1.0], mouse: [1.8, 1.4, 0.2], animal: [2.1, 1.0, 0.8],
  it: [1.5, 0.7, 0.1], he: [1.3, 0.9, -0.1], she: [1.3, 1.0, -0.2], they: [1.2, 0.6, 0.0],
  mat: [0.6, -1.9, 0.5], floor: [0.9, -2.0, 0.2], house: [0.3, -1.6, 1.0], tree: [0.8, -1.4, 1.3], garden: [0.5, -1.7, 1.2], street: [0.2, -2.1, 0.7],
  sat: [-1.2, 1.8, 0.2], ran: [-1.5, 1.5, 0.6], slept: [-1.0, 2.0, -0.3], was: [-0.8, 1.2, -0.6], is: [-0.8, 1.1, -0.7], chased: [-1.6, 1.4, 0.9], ate: [-1.3, 1.9, 0.5], saw: [-1.1, 1.6, 0.0],
  tired: [0.2, 1.4, 1.8], happy: [0.0, 1.0, 2.0], big: [0.4, 0.6, 2.1], small: [0.5, 0.4, 1.9], hungry: [0.3, 1.6, 1.7],
  the: [-1.6, -1.2, -1.0], a: [-1.5, -1.0, -1.2], on: [-1.0, -1.6, -0.6], in: [-1.1, -1.5, -0.4], under: [-0.9, -1.8, -0.3], because: [-1.9, -0.5, -1.3], and: [-1.8, -0.3, -1.1], of: [-1.4, -0.9, -0.8],
}
const embed = (w: string): Vec => {
  if (VOCAB[w]) return VOCAB[w]
  const r = rng([...w].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7))
  return [0, 0, 0].map(() => (r.u() * 2 - 1) * 2)
}
const posEnc = (p: number): Vec => [Math.sin(p * 0.9), Math.cos(p * 0.9), Math.sin(p * 0.45)].map((v) => v * 0.35)
/** Label lightness encodes attention weight while staying ≥ 8:1 on the stage (guide → white). */
const weightInk = (w: number) => `color-mix(in oklab, ${C.white} ${Math.round(100 * Math.min(1, w * 3))}%, ${C.guide})`
const rotZ = (th: number, s: number): Mat => [[s * Math.cos(th), -s * Math.sin(th), 0], [s * Math.sin(th), s * Math.cos(th), 0], [0, 0, s]]

/** Exponential smoothing of a numeric array toward its target (rAF-driven); snaps under reduced motion. */
function useTween(target: number[], speed = 9) {
  const [cur, setCur] = useState(target)
  const ref = useRef(cur)
  const reduced = useReducedMotion()
  const key = target.map((v) => v.toFixed(4)).join()
  useEffect(() => {
    if (reduced) {
      ref.current = target
      setCur(target)
      return
    }
    let raf = 0, last = performance.now()
    const tick = (now: number) => {
      const a = 1 - Math.exp(((last - now) / 1000) * speed)
      last = now
      ref.current = target.map((v, i) => lerp(ref.current[i] ?? v, v, a))
      setCur(ref.current)
      if (ref.current.some((v, i) => Math.abs(v - target[i]) > 1e-3)) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [key, reduced])
  return target.map((v, i) => cur[i] ?? v)
}

export default function Attention() {
  const [text, setText] = useState('the cat sat on the mat because it was tired')
  const [qi, setQi] = useState(7)
  const [theta, setTheta] = useState(0)
  const [temp, setTemp] = useState(1)
  const [pe, setPe] = useState(true)
  const [causal, setCausal] = useState(false)
  const tokens = useMemo(() => text.toLowerCase().replace(/[^a-z\s]/g, '').split(/\s+/).filter(Boolean).slice(0, 14), [text])
  const n = tokens.length
  const q = Math.min(qi, n - 1)

  const { E, A, Q } = useMemo(() => {
    const E = tokens.map((w, p) => (pe ? add(embed(w), posEnc(p)) : embed(w)))
    const WQ = rotZ(theta, 1)
    const Q = E.map((e) => mulMV(WQ, e)) // W_K = W_V = I to keep keys/values at the embeddings
    const A = Q.map((qv, i) => {
      const s = E.map((k, j) => (causal && j > i ? -Infinity : dot(qv, k) / (Math.sqrt(3) * temp)))
      const m = Math.max(...s)
      const ex = s.map((v) => Math.exp(v - m))
      const z = ex.reduce((a, b) => a + b, 0)
      return ex.map((v) => v / z)
    })
    return { E, A, Q }
  }, [tokens, theta, temp, pe, causal])

  const w = useTween(n ? A[q] : [])
  useEffect(() => () => void (document.body.style.cursor = ''), []) // a hovered sphere must not leave the pointer cursor behind
  const z = E.reduce((acc, e, j) => add(acc, scale(e, w[j] ?? 0)), [0, 0, 0])
  const top = n ? A[q].map((a, j) => ({ a, t: tokens[j] })).sort((x, y) => y.a - x.a).slice(0, 3) : []

  return (
    <>
      {n > 0 && (
        <Stage dim={3} camPos={[5, -6.5, 4]} label={`3D embeddings of ${n} tokens; query “${tokens[q]}” with lines weighted by attention, and its output z`}>
          <Axes dim={3} extent={2.6} opacity={0.18} />
          {E.map((e, j) => {
            const wj = w[j] ?? 0
            return (
              <group key={j}>
                {j !== q && <Line points={[to3(E[q]), to3(e)]} color={C.pos} lineWidth={0.5 + 9 * wj} transparent opacity={0.12 + 0.88 * wj} />}
                <mesh
                  position={to3(e)}
                  onClick={(ev) => (ev.stopPropagation(), setQi(j))}
                  onPointerOver={() => (document.body.style.cursor = 'pointer')}
                  onPointerOut={() => (document.body.style.cursor = '')}
                >
                  <sphereGeometry args={[0.09 + 0.2 * Math.sqrt(wj), 24, 16]} />
                  <meshStandardMaterial color={j === q ? C.amber : C.pos} emissive={j === q ? C.amber : C.pos} emissiveIntensity={j === q ? 0.6 : 1.4 * wj} transparent opacity={0.45 + 0.55 * Math.max(wj * 2, j === q ? 1 : 0)} />
                </mesh>
                <Label position={add(to3(e), [0, 0, 0.32]) as V3} color={j === q ? C.amber : weightInk(wj)}>
                  {tokens[j]} <span className="text-label font-normal">{(wj * 100).toFixed(0)}%</span>
                </Label>
              </group>
            )
          })}
          <Arrow to={to3(Q[q])} color={C.amber} width={2.5} dashed label={<M>{'\\mathbf{q}'}</M>} />
          <Arrow to={to3(z)} color={C.green} width={4} label={<M>{'\\mathbf{z}=\\sum_j \\alpha_j\\mathbf{v}_j'}</M>} />
        </Stage>
      )}
      <Panel title="Sequence Models: Attention" formula="\operatorname{Attn}(Q,K,V) = \operatorname{softmax}\!\Big(\frac{QK^\top}{\sqrt{d}\,\tau}\Big)V" hint="Click a token sphere (or a heatmap row) to make it the query">
        <Section title="Sequence">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            name="sentence"
            aria-label="Input sentence"
            aria-describedby={n ? undefined : 'sentence-empty'}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="done"
            className="h-8 w-full rounded-md border border-input bg-background px-xs transition-colors duration-150 hover:border-muted-foreground"
          />
          {!n && (
            <p id="sentence-empty" className="text-muted-foreground">
              Type at least one word to see its attention pattern.
            </p>
          )}
          <div className="flex flex-wrap gap-2xs">
            {tokens.map((t, j) => (
              <button
                key={j}
                type="button"
                aria-pressed={j === q}
                onClick={() => setQi(j)}
                className="h-6 rounded-xs border px-xs transition-colors duration-150"
                style={j === q ? { borderColor: C.amber, color: C.amber, background: tint(C.amber, 0.12) } : { borderColor: 'var(--border)', background: tint(C.pos, (w[j] ?? 0) * 0.5) }}
              >
                {t}
              </button>
            ))}
          </div>
        </Section>
        {n > 0 && (
          <>
            <Section title="Projections & scaling">
              <SliderRow label={<>rotate <M>{'W_Q'}</M> (θ)</>} name="Query rotation θ" value={theta} min={-Math.PI} max={Math.PI} onChange={setTheta} format={(v) => `${((v * 180) / Math.PI).toFixed(0)}°`} />
              <SliderRow label={<>temperature <M>{'\\tau'}</M></>} name="Temperature τ" value={temp} min={0.15} max={3} onChange={setTemp} />
              <Toggle label="Positional encoding" checked={pe} onChange={setPe} />
              <Toggle label="Causal mask (decoder)" checked={causal} onChange={setCausal} />
              <Stats>
                <Stat label="query">“{tokens[q]}”</Stat>
                <Stat label="entropy H(α)">{fmt(-A[q].reduce((s, a) => s + (a > 0 ? a * Math.log2(a) : 0), 0))} bits</Stat>
              </Stats>
            </Section>
            <Section title={<>Attention matrix <M>{'A = \\operatorname{softmax}(QK^\\top/\\sqrt{d})'}</M></>}>
              {/* Mouse shortcut only: rows repeat the token buttons above, so cells stay out of the tab order and the summary speaks for the grid. */}
              <p className="sr-only">
                {`Query “${tokens[q]}” attends most to ${top.map((x) => `“${x.t}” ${(x.a * 100).toFixed(0)}%`).join(', ')}.`}
              </p>
              <div aria-hidden className="mx-auto grid w-full max-w-[250px] gap-px" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
                {A.flatMap((row, i) =>
                  row.map((a, j) => (
                    <button
                      key={`${i}-${j}`}
                      type="button"
                      tabIndex={-1}
                      title={`${tokens[i]} → ${tokens[j]}: ${(a * 100).toFixed(1)}%`}
                      onClick={() => setQi(i)}
                      className="aspect-square rounded-xs"
                      style={{ background: tint(C.pos, Math.sqrt(a)), outline: i === q ? `1px solid ${C.amber}` : undefined, outlineOffset: 0 }}
                    />
                  )),
                )}
              </div>
              <p className="text-muted-foreground">
                Each row is a probability distribution. The query “it” scores highest against nearby noun embeddings, so its output <M>{'\\mathbf{z}'}</M> moves toward “cat”. Lower τ sharpens the softmax, and rotating <M>{'W_Q'}</M> changes what each token looks for.
              </p>
            </Section>
          </>
        )}
      </Panel>
    </>
  )
}
