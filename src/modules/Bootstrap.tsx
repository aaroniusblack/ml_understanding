import { useMemo, useState } from 'react'
import { PlotStage } from '@/components/Stage'
import { Explainer, M, Panel, Section, Segmented, SliderRow, Stat, Stats, Tx } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n'
import { bootstrap, type Statistic } from '@/lib/bootstrap'
import { C } from '@/lib/palette'

const num = (v: number) => v.toFixed(3)
const percent = (v: number) => (100 * v).toFixed(1) + '%'
const y = (v: number) => 151 - 11.5 * v

export default function Bootstrap() {
  const t = useT()
  const T = t.bootstrap
  const [stat, setStat] = useState<Statistic>('mean')
  const [n, setN] = useState(16)
  const [count, setCount] = useState(1)
  const [seed, setSeed] = useState(7)
  const r = useMemo(() => bootstrap(stat, n, count, seed), [stat, n, count, seed])
  const setup = (b: number) => {
    setN(16)
    setSeed(7)
    setCount(b)
  }
  const peak = Math.max(1, ...r.bins)
  const line = (fit: typeof r.original) =>
    'M32 ' + y(fit.intercept) + ' L352 ' + y(fit.intercept + (stat === 'slope' ? 10 * fit.value : 0))
  const x = (v: number) => 32 + (320 * (v - r.low)) / (r.high - r.low)
  const copies = T.copies + ' · ' + r.copies.join(', ')
  return (
    <>
      <PlotStage label={[T[stat], T.watch, T[`${stat}Watch`], copies].join(' ')}>
        <defs>
          <clipPath id="bootstrap-plot">
            <rect x="32" y="36" width="320" height="115" />
          </clipPath>
        </defs>
        <text x="32" y="17" textAnchor="start" fill={C.green}>
          {T.original} {num(r.original.value)}
        </text>
        <text x="368" y="17" textAnchor="end" fill={C.amber}>
          {T.current} {r.current ? num(r.current.value) : '—'}
        </text>
        {[0, 5, 10].map((v) => (
          <g key={v} fill={C.guide}>
            <path d={`M32 ${y(v)}h320 M${32 + 32 * v} 36V151`} stroke={C.grid} />
            <text x="14" y={y(v) + 5}>
              {v}
            </text>
            <text x={32 + 32 * v} y="175">
              {v}
            </text>
          </g>
        ))}
        <text x="14" y="17">
          y
        </text>
        <text x="373" y="175">
          x
        </text>
        <g clipPath="url(#bootstrap-plot)" fill="none">
          {stat === 'slope' &&
            r.fits
              .slice(r.current ? -101 : -100, r.current ? -1 : undefined)
              .map((fit, i) => <path key={i} d={line(fit)} stroke={C.k} opacity=".18" />)}
          <path d={line(r.original)} stroke={C.green} strokeWidth="2.5" />
          {r.current && <path d={line(r.current)} stroke={C.amber} strokeWidth="2.5" strokeDasharray="6 3" />}
        </g>
        {r.rows.map((row, i) => (
          <g key={i} transform={`translate(${32 + 32 * row.x},${y(row.y)})`}>
            <circle
              r={r.copies[i] ? 9.5 : 5}
              fill={r.copies[i] ? C.amber : 'var(--background)'}
              stroke={r.copies[i] ? 'none' : C.guide}
              strokeWidth="1.5"
            />
            {!!r.copies[i] && (
              <text y="5" fontWeight="bold" fill="var(--background)">
                {r.copies[i]}
              </text>
            )}
          </g>
        ))}
        <text x="32" y="201" textAnchor="start">
          {T.frequency} · {T[stat]}
        </text>
        <text x="352" y="201" textAnchor="end">
          B = {count}
        </text>
        <path d="M32 216H352 M32 290H352" stroke={C.grid} />
        <text x="30" textAnchor="end" y="221" fill={C.guide}>
          {peak}
        </text>
        {r.bins.map((b, i) => (
          <rect
            key={i}
            x={32 + (320 * i) / r.bins.length}
            y={290 - (74 * b) / peak}
            width={320 / r.bins.length - 1}
            height={(74 * b) / peak}
            fill={C.k}
          />
        ))}
        <path d="M192 210V294" stroke={C.green} strokeWidth="2" />
        {r.current && (
          <path d={`M${x(r.current.value)} 210V294`} stroke={C.amber} strokeWidth="2" strokeDasharray="6 3" />
        )}
        <text x="32" textAnchor="start" y="311">
          {num(r.low)}
        </text>
        <text x="192" y="311" fill={C.green}>
          {num(r.original.value)}
        </text>
        <text x="352" textAnchor="end" y="311">
          {num(r.high)}
        </text>
      </PlotStage>
      <Panel title={t.app.titles.bootstrap} hint={T.hint}>
        <Explainer
          key={stat}
          id={'bootstrap-' + stat}
          content={{
            picture: T.picture,
            watch: T.watch + ' ' + T[`${stat}Watch`],
            try: [
              { text: T.first, action: T.start },
              { text: T[`${stat}Try`], action: stat === 'mean' ? T.compare : stat === 'median' ? T.middle : T.lines },
            ],
            aha: T.aha,
            pitfall: T.pitfall,
          }}
          actions={[() => setup(1), () => setup(20)]}
        />
        <Section title={T.statistic}>
          <Segmented
            label={T.statistic}
            value={stat}
            onChange={setStat}
            options={(['mean', 'median', 'slope'] as const).map((value) => ({ value, label: T[value] }))}
          />
          <SliderRow label={T.n} min={8} max={16} step={1} format={String} value={n} onChange={setN} />
          <SliderRow label={T.seed} min={1} max={100} step={1} format={String} value={seed} onChange={setSeed} />
          <SliderRow label={T.count} min={1} max={1000} step={1} format={String} value={count} onChange={setCount} />
          <div className="flex gap-xs">
            <Button size="sm" disabled={count === 1000} onClick={() => setCount(count + 1)}>
              {T.step}
            </Button>
            <Button size="sm" onClick={() => setCount(1000)}>
              {T.thousand}
            </Button>
          </div>
        </Section>
        <div role="status" className="flex flex-col gap-md">
          <span className="sr-only">
            {T[stat]} · B = {count} · {copies}
          </span>
          <Section title={T.results}>
            <Stats>
              <Stat label={T.empirical}>{r.se === null ? T.more : num(r.se)}</Stat>
              <Stat label={T.formula}>{r.original.se === null ? T.unavailable : num(r.original.se)}</Stat>
            </Stats>
            {r.fits.length < count && (
              <p>
                {T.skipped} · {count - r.fits.length}
              </p>
            )}
          </Section>
          <Section
            title={T.distinct}
            aside={
              <span>
                {r.distinct}/{n} · {percent(r.distinct / n)}
              </span>
            }
          >
            <Stats>
              <Stat label={T.average}>{percent(r.share)}</Stat>
              <Stat label={T.expected}>{percent(r.expected)}</Stat>
            </Stats>
            <M>{String.raw`1-(1-1/n)^n\to 1-e^{-1}`}</M>
          </Section>
        </div>
        <Section title={T.rule}>
          <p>
            <Tx>{T[`${stat}Rule`]}</Tx>
          </p>
          {stat === 'mean' && <M>{String.raw`SE=\sqrt{\frac{\sum_i(y_i-\bar y)^2}{n(n-1)}}`}</M>}
          {stat === 'slope' && (
            <>
              <M>{String.raw`S_{xx}=\sum_i(x_i-\bar x)^2`}</M>
              <M>{String.raw`\hat\beta_1=\frac{\sum_i(x_i-\bar x)(y_i-\bar y)}{S_{xx}}`}</M>
              <M>{String.raw`SE=\sqrt{\frac{RSS}{(n-2)S_{xx}}}`}</M>
            </>
          )}
          <p>
            <Tx>{T.spread}</Tx>
          </p>
          <M>{String.raw`SE_* = \sqrt{\frac{\sum_{b=1}^{B}(T_b^*-\bar T^*)^2}{B-1}}`}</M>
        </Section>
      </Panel>
    </>
  )
}
