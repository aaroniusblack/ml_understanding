import { useMemo, useState } from 'react'
import { Line } from '@react-three/drei'
import { Stage } from '@/components/Stage'
import { Dots, Label, Segs, Surface } from '@/components/three'
import { Explainer, M, MatrixInput, Panel, Presets, Section, SliderRow, Stat, Stats, Swatch, Toggle, Tx } from '@/components/controls'
import { useT } from '@/i18n'
import { isoLines, sampleGrid } from '@/lib/contour'
import { fmt, norm, type Mat, type V3, type Vec } from '@/lib/math'
import { C } from '@/lib/palette'
import { equalColumns, nearColumns, penalties, ridge } from '@/lib/ridge'

const pair = (v: Vec, digits = 2) => '(' + v.map(x => fmt(x, digits)).join(', ') + ')'
const strength = (i: number) => String(penalties[i])

export default function Ridge() {
  const t = useT()
  const T = t.ridge
  const [data, setData] = useState(nearColumns)
  const [index, setIndex] = useState(0)
  const [disk, setDisk] = useState(true)
  const [path, setPath] = useState(true)
  const [top, setTop] = useState(false)
  function setup(rows: Mat) {
    setData(rows)
    setIndex(0)
    setDisk(true)
    setPath(true)
    setTop(false)
  }
  const model = useMemo(() => ridge(data), [data])
  const lambda = penalties[index]
  const fit = model.fit(lambda)
  const scale = 3 / model.extent
  const radius = norm(fit.beta) * scale
  const x = fit.beta[0] * scale
  const y = fit.beta[1] * scale
  const floor = useMemo(() => {
    const grid = sampleGrid((a, b) => model.rss(a / scale, b / scale), -3, 3, -3, 3, 120)
    const min = model.fit(0).rss
    const span = Math.max(...grid.vals) - min
    const contours = Array.from({ length: 14 }, (_, i) =>
      isoLines(grid, min + span * ((i + 1) / 15) ** 3)).flat()
    const points = model.path.map(([a, b]): V3 => [a * scale, b * scale, 0.03])
    return { contours, points }
  }, [model, scale])
  const height = useMemo(() => {
    const loss = (a: number, b: number) => model.loss(a, b, lambda)
    const r = model.extent
    const peak = Math.max(loss(r, r), loss(-r, r), loss(r, -r), loss(-r, -r))
    const min = fit.rss + fit.penalty
    const span = peak - min || 1
    return (a: number, b: number) => 1.4 + 2.6 * Math.log1p(30 * Math.max(0, loss(a / scale, b / scale) - min) / span) / Math.log(31)
  }, [model, scale, lambda, fit.rss, fit.penalty])

  return <>
    <Stage frameloop="demand" dim={top ? 2 : 3} extent={4.9} camPos={[2, -13, 9]} target={[0, 0, 1.8]} label={T.stage}>
      {!top && <>
        <Surface seg={72} f={height} opacity={0.68} />
        <Segs data={[x, y, 0, x, y, 1.4]} color={C.white} dashed />
        <mesh position={[x, y, 1.4]} renderOrder={2}>
          <sphereGeometry args={[0.1]} />
          <meshBasicMaterial color={C.white} transparent depthTest={false} />
        </mesh>
      </>}
      <Segs data={floor.contours} color={C.guide} opacity={0.6} width={1} />
      <Segs data={[-3,0,0, 3,0,0, 0,-3,0, 0,3,0]} color={C.white} />
      <Label position={[3.35,0,0]}><M>{'β_1'}</M></Label>
      <Label position={[0,3.35,0]}><M>{'β_2'}</M></Label>
      {disk && radius > 0 && <>
        <mesh position={[0,0,0.01]}>
          <circleGeometry args={[radius, 128]} />
          <meshBasicMaterial color={C.violet} transparent opacity={0.25} depthWrite={false} />
        </mesh>
        <Line points={Array.from({ length: 129 }, (_, i): V3 => [radius * Math.cos(i * Math.PI / 64), radius * Math.sin(i * Math.PI / 64), 0.02])} color={C.violet} lineWidth={2} />
      </>}
      {path && <Line points={floor.points} color={C.amber} lineWidth={3} />}
      <Dots pts={[[x, y, 0.06]]} colors={C.white} r={0.09} />
    </Stage>
    <Panel title={t.app.titles.ridge} formula="L(\beta)=\|y-X\beta\|^2+\lambda\|\beta\|^2" hint={top ? T.floor : T.hint}>
      <Explainer id="ridge" content={T.plain} actions={[() => setup(nearColumns), () => setup(equalColumns)]} />
      <Section title={T.strength}>
        <SliderRow label="λ" name={T.strength} value={index} min={0} max={penalties.length - 1} step={1} format={strength} onChange={setIndex} />
        <Presets items={[0, 0.2, 2, 20].map(value => ({ name: 'λ = ' + value, value }))} onPick={v => setIndex(penalties.indexOf(v))} />
        <div role="status">
          {!fit.unique && <p className="pb-sm">{T.family}</p>}
          <Stats>
            <Stat label="β̂">{pair(fit.beta)}</Stat>
            <Stat label="β̂₀">{fmt(fit.offset)}</Stat>
            <Stat label="RSS">{fmt(fit.rss, 4)}</Stat>
            <Stat label={t.regression.penalty}>{fmt(fit.penalty, 4)}</Stat>
          </Stats>
        </div>
        <Toggle label={T.top} checked={top} onChange={setTop} />
        <Toggle label={<><Swatch color={C.amber} /> {T.path}</>} checked={path} onChange={setPath} />
        <Toggle label={<><Swatch color={C.violet} /> {T.disk}</>} checked={disk} onChange={setDisk} />
        {disk && <p className="text-muted-foreground">{T.geometry}</p>}
      </Section>
      <Section title={T.data}>
        <Presets items={[{ name: T.near, value: nearColumns }, { name: T.equal, value: equalColumns }]} onPick={setup} />
        <MatrixInput value={data} onChange={setData} label="[X\mid y]=" name={T.inputs} />
        <p>{T.center}</p>
      </Section>
      <Section title={T.spectrum}>
        <Stats>
          <Stat label="XᵀX">{pair(model.eigen, 4)}</Stat>
          <Stat label="XᵀX + λI">{pair(fit.shifted, 4)}</Stat>
          <Stat className="col-span-2" label={T.df}>{fmt(fit.df, 4)}</Stat>
        </Stats>
        <M>{'df=\\sum_{j:d_j>0} d_j^2/(d_j^2+\\lambda)'}</M>
        <p><Tx>{T.degrees}</Tx></p>
      </Section>
      <Section title={T.derive}>
        <p>{T.gradient}</p>
        <M>{'\\nabla L=-2X^\\top(y-X\\beta)+2\\lambda\\beta'}</M>
        <M>{'(X^\\top X+\\lambda I)\\hat\\beta=X^\\top y'}</M>
        <p>{T.offset}</p>
        <M>{'\\hat\\beta_0=\\bar y-\\bar x^\\top\\hat\\beta'}</M>
      </Section>
    </Panel>
  </>
}
