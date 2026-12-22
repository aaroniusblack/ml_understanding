import { useMemo, useState } from 'react'
import { PlotStage } from '@/components/Stage'
import { Explainer, M, Panel, Presets, Section, Segmented, SliderRow, Stat, Stats, Toggle } from '@/components/controls'
import { useT } from '@/i18n'
import { C } from '@/lib/palette'
import { folds, grid, holdout, mean, polyfit, range, sample, simulate, truth, validate } from '@/lib/polyfit'
import { design, methods, nested, noise, screening, type Method } from '@/lib/selection'

const modes = ['fit', 'cv', 'leak', 'select'] as const
type Mode = (typeof modes)[number]
const num = (x: number) => (x >= 1000 ? x.toExponential(2) : x.toFixed(3))
const X = (x: number) => 199 + 161 * x
const Y = (y: number) => 153 - 57 * y
const points = (curve: number[]) => curve.map((v, i) => X(grid[i]) + ',' + Y(v)).join(' ')

function Errors({ results, index }: { results: ReturnType<typeof simulate>; index: number }) {
  const t = useT()
  const T = t.biasvar
  const peak = Math.max(...results.flatMap((r) => [r.train, r.test]))
  const x = (i: number) => 20 + i * 43
  const y = (v: number) => 88 - (65 * v) / peak
  return (
    <svg
      viewBox="0 0 300 114"
      className="w-full font-mono"
      role="img"
      aria-label={T.median}
      fontSize={13}
      textAnchor="middle"
      fill="currentColor"
    >
      <text x="54" y="13" fill={C.green}>
        {T.train}
      </text>
      <text x="246" y="13" fill={C.amber}>
        {T.test}
      </text>
      <path d={`M20 88H278 M${x(index)} 21V88`} stroke={C.dim} />
      {(['train', 'test'] as const).map((key, j) => (
        <g key={key} fill={j ? C.amber : C.green}>
          <polyline
            fill="none"
            stroke={j ? C.amber : C.green}
            strokeWidth="2"
            strokeDasharray={j ? undefined : '5 3'}
            points={results.map((r, i) => x(i) + ',' + y(r[key])).join(' ')}
          />
          {results.map((r, i) => (
            <circle key={i} cx={x(i)} cy={y(r[key])} r={i === index ? 5 : 2} />
          ))}
        </g>
      ))}
      {results.map((_, i) => (
        <text key={i} x={x(i)} y="106" fill={i === index ? C.white : C.guide}>
          {i + 2}
        </text>
      ))}
    </svg>
  )
}

function Curves({ cv, header }: LessonProps & { cv: boolean }) {
  const t = useT()
  const T = t.biasvar
  const [p, setP] = useState(4)
  const [sigma, setSigma] = useState(0.3)
  const [n, setN] = useState(20)
  const [seed, setSeed] = useState(1)
  const [lambda, setLambda] = useState(0)
  const [overlay, setOverlay] = useState(false)
  const [k, setK] = useState(5)
  const [fold, setFold] = useState(1)
  const data = useMemo(() => sample(seed, n, sigma), [seed, n, sigma])
  const results = useMemo(() => (cv ? [] : simulate(seed, n, sigma, lambda)), [cv, seed, n, sigma, lambda])
  const result = results[p - 2]
  const model = polyfit(data, p, lambda)
  const [shuffle, setShuffle] = useState(1)
  const half = cv ? holdout(data, p, lambda, shuffle) : null
  const validation = cv ? validate(data, p, lambda, k || n) : null
  const split = validation?.splits[fold - 1]
  const many = overlay && !cv
  const curves = many ? result.curves.slice(0, 30) : []
  const line = many ? grid.map((_, i) => mean(curves.map((c) => c[i]))) : grid.map((split?.model ?? model).predict)
  const loo = cv && k ? validate(data, p, lambda, n).mse : validation?.mse
  return (
    <>
      <PlotStage label={cv ? T.cvHint : T.fitHint}>
        <text x="66" y="20" fill={C.guide}>
          {T.actual}
        </text>
        <text x="187" y="20" fill={C.green}>
          {many ? T.average : T.fitted}
        </text>
        <text x="312" y="20" fill={cv ? C.amber : C.white}>
          {cv ? T.test + ' · ' + fold : 'n = ' + n}
        </text>
        {[-2, -1, 0, 1, 2].map((v) => (
          <g key={v}>
            <path d={`M38 ${Y(v)}H360`} stroke={v ? C.grid : C.dim} strokeWidth=".7" />
            <text x="20" y={Y(v) + 5} fill={C.guide}>
              {v}
            </text>
          </g>
        ))}
        {[-1, -0.5, 0, 0.5, 1].map((v) => (
          <g key={v}>
            <path d={`M${X(v)} 39V267`} stroke={C.grid} strokeWidth=".7" />
            <text x={X(v)} y="286" fill={C.guide}>
              {v}
            </text>
          </g>
        ))}
        <clipPath id="window-fit">
          <rect x="34" y="38" width="330" height="230" />
        </clipPath>
        <g clipPath="url(#window-fit)">
          {curves.map((c, i) => (
            <polyline key={i} points={points(c)} stroke={C.violet} strokeOpacity=".44" fill="none" />
          ))}
          <polyline
            points={points(grid.map(truth))}
            stroke={C.guide}
            strokeDasharray="5 4"
            strokeWidth="2"
            fill="none"
          />
          <polyline points={points(line)} stroke={C.green} strokeWidth="2.3" fill="none" />
          {data.map(({ x, y }, i) =>
            split?.test.includes(i) ? (
              <g key={i} stroke={C.amber}>
                <path d={`M${X(x)} ${Y(y)}V${Y(split.model.predict(x))}`} strokeWidth="1.5" />
                <circle cx={X(x)} cy={Y(y)} r="3.6" fill={C.amber} />
              </g>
            ) : (
              <circle key={i} cx={X(x)} cy={Y(y)} r="2.6" fill={C.white} />
            ),
          )}
        </g>
        <text x="199" y="311">
          {cv ? 'CV = ' + num(validation!.mse) : 'p = ' + p + '   ·   ' + T.test + ' = ' + num(result.test)}
        </text>
      </PlotStage>
      <Panel title={t.app.titles.biasvar} hint={cv ? T.cvHint : T.fitHint} formula="y=\sin(3x)+\varepsilon">
        {header((preset) => {
          setP(cv || preset === 2 ? 4 : 2)
          setOverlay(!cv && preset === 2)
          setShuffle(1)
          setK(cv && preset === 2 ? 0 : 5)
          setSeed(1)
          setFold(1)
          setLambda(0)
          setSigma(0.3)
          setN(20)
        })}
        <Section title={T.seed + ' ' + seed}>
          <Presets items={[{ name: T.draw, value: seed + 1 }]} onPick={setSeed} />
          {!cv && <Toggle label={T.overlay} checked={overlay} onChange={setOverlay} />}
          {cv && (
            <>
              <Segmented
                label={T.folds}
                value={k}
                options={[2, 5, 10, 0].map((value) => ({ value, label: value || 'LOOCV' }))}
                onChange={(v) => {
                  setK(v)
                  setFold(1)
                }}
              />
              <SliderRow label={T.fold} min={1} max={k || n} step={1} format={String} value={fold} onChange={setFold} />
            </>
          )}
          <SliderRow label={T.flex} min={2} max={8} step={1} format={String} value={p} onChange={setP} />
          <SliderRow label={T.noise} min={0} max={0.6} step={0.05} value={sigma} onChange={setSigma} />
          <SliderRow
            label={T.count}
            min={20}
            max={80}
            step={10}
            format={String}
            value={n}
            onChange={(v) => {
              setN(v)
              setFold(1)
            }}
          />
          <SliderRow label={T.penalty} min={0} max={5} step={0.1} value={lambda} onChange={setLambda} />
        </Section>
        {validation && split ? (
          <>
            <Section title={T.rows}>
              <div role="status">
                <Stats>
                  <Stat label={T.fold}>{num(mean(split.losses))}</Stat>
                  <Stat label="CV">{num(validation.mse)}</Stat>
                  <Stat label={T.shortcut}>{num(model.loo)}</Stat>
                  <Stat label={T.refit}>{num(loo!)}</Stat>
                </Stats>
              </div>
              <p>
                {T.held} · {split.test.map((i) => i + 1).join(', ')}
              </p>
              <details>
                <summary className="cursor-pointer">
                  {T.folds} · {k || n}
                </summary>
                {validation.splits.map((s, i) => (
                  <p key={i}>
                    {i + 1} → {s.test.map((j) => j + 1).join(', ')}
                  </p>
                ))}
              </details>
              <p>{T.cvMath}</p>
              <M>{String.raw`CV_n=\frac1n\sum_i\big(\frac{y_i-\hat y_i}{1-h_{ii}}\big)^2`}</M>
            </Section>
            {half && (
              <Section title={T.half}>
                <p>{T.halfHint}</p>
                <Presets items={[{ name: T.resplit, value: shuffle + 1 }]} onPick={setShuffle} />
                <div role="status">
                  <Stat label="MSE">{num(half.mse)}</Stat>
                  <p>
                    {T.held} · {half.test.map((i) => i + 1).join(', ')}
                  </p>
                </div>
              </Section>
            )}
          </>
        ) : (
          <Section title={T.median}>
            <Errors results={results} index={p - 2} />
            <div role="status">
              <Stats>
                <Stat label={T.train}>{num(result.train)}</Stat>
                <Stat label={T.test}>{num(result.test)}</Stat>
                <Stat label="Bias²">{num(result.bias2)}</Stat>
                <Stat label={T.variance}>{num(result.variance)}</Stat>
                <Stat label="σ²">{num(sigma ** 2)}</Stat>
                <Stat label={T.risk}>{num(result.error)}</Stat>
              </Stats>
            </div>
            <p>{T.riskMath}</p>
            <M>{String.raw`B(x)=E[\hat f(x)]-f(x)`}</M>
            <M>{String.raw`V(x)=E[(\hat f(x)-E[\hat f(x)])^2]`}</M>
            <M>{String.raw`E[(Y-\hat f)^2]=B^2+V+\sigma^2`}</M>
          </Section>
        )}
        <Section title={T.details}>
          <p>{T.fitMath}</p>
          <M>{String.raw`\min_\beta RSS+\lambda\sum_{j=1}^{p-1}\beta_j^2`}</M>
        </Section>
      </Panel>
    </>
  )
}

function Selection({ select, header }: LessonProps & { select: boolean }) {
  const t = useT()
  const T = t.biasvar
  const [seed, setSeed] = useState(1)
  const [p, setP] = useState(500)
  const [repeat, setRepeat] = useState(false)
  const [fold, setFold] = useState(1)
  const [method, setMethod] = useState<Method>('best')
  const runs = useMemo(
    () => (select ? [] : range(repeat ? 20 : 1).map((i) => screening(noise(seed + i, p)))),
    [select, repeat, seed, p],
  )
  const comparisons = useMemo(() => (select ? methods.map((m) => nested(design(seed), m)) : []), [select, seed])
  const current = comparisons[methods.indexOf(method)]?.splits[fold - 1]
  const scores = select ? [] : [mean(runs.map((r) => r.leaked)), mean(runs.map((r) => r.clean))]
  const rows = folds(40, 5)
  const ids = (a: number[]) => a.map((i) => i + 1).join(', ') || '∅'
  return (
    <>
      <PlotStage label={select ? T.selectHint : T.leakHint}>
        {select ? (
          <>
            <text x="44" y="23">
              {T.size}
            </text>
            {range(5).map((j) => (
              <text key={j} x={105 + 34 * j} y="23">
                x{j + 1}
              </text>
            ))}
            <text x="320" y="23">
              {T.inner}
            </text>
            {current.models.map((m, i) => (
              <g key={i} transform={`translate(0 ${52 + 40 * i})`} fill={i === current.size ? C.amber : C.white}>
                <path d="M18 18H362" stroke={C.grid} />
                <text x="44" y="5">
                  {i}
                </text>
                {range(5).map((j) => (
                  <circle
                    key={j}
                    cx={105 + 34 * j}
                    r={m.ids.includes(j) ? 6 : 1.5}
                    fill={m.ids.includes(j) ? 'currentColor' : C.dim}
                    style={{ color: i === current.size ? C.amber : C.green }}
                  />
                ))}
                <text x="320" y="5">
                  {num(current.errors[i])}
                </text>
              </g>
            ))}
            <text x="190" y="303">
              {T[method]} · {T.outer} {fold} · {num(current.error)}
            </text>
          </>
        ) : (
          <>
            {scores.map((v, i) => (
              <g key={i} transform={`translate(0 ${32 + i * 43})`}>
                <text x="12" y="4" textAnchor="start">
                  {i ? T.local : T.global}
                </text>
                <rect
                  x="95"
                  y="-8"
                  width={(185 * v) / Math.max(...scores, 1)}
                  height="14"
                  fill={i ? C.green : C.violet}
                />
                <text x="366" y="4" textAnchor="end">
                  {num(v)}
                </text>
              </g>
            ))}
            <text x="190" y="119">
              {T.rows}
            </text>
            {rows.map((r, i) => (
              <g key={i} transform={`translate(0 ${151 + 35 * i})`} fill={i + 1 === fold ? C.amber : C.guide}>
                <path stroke={C.grid} d="M13 -18H367" />
                <text x="31" y="5">
                  F{i + 1}
                </text>
                {r.test.map((j, k) => (
                  <text x={78 + 39 * k} y="5" key={j}>
                    {j + 1}
                  </text>
                ))}
              </g>
            ))}
          </>
        )}
      </PlotStage>
      <Panel
        title={t.app.titles.biasvar}
        hint={select ? T.selectHint : T.leakHint}
        formula={select ? 'CV_{4} \\to CV_{5}' : 'j^*=\\arg\\max_j |r(x_j,y)|'}
      >
        {header((preset) => {
          setP(preset === 1 ? 5 : 500)
          setMethod(preset === 2 ? 'forward' : 'best')
          setFold(1)
          setSeed(1)
          setRepeat(false)
        })}
        <Section title={T.seed + ' ' + seed}>
          <Presets items={[{ name: T.draw, value: seed + 1 }]} onPick={setSeed} />
          {select ? (
            <Segmented
              label={T.method}
              value={method}
              onChange={setMethod}
              options={methods.map((value) => ({ value, label: T[value] }))}
            />
          ) : (
            <>
              <SliderRow label={T.features} min={5} max={500} step={5} format={String} value={p} onChange={setP} />
              <Toggle label={T.repeat} checked={repeat} onChange={setRepeat} />
            </>
          )}
          <SliderRow label={T.fold} min={1} max={5} step={1} format={String} value={fold} onChange={setFold} />
          <p>
            {T.held} · {ids(rows[fold - 1].test)}
          </p>
        </Section>
        {select ? (
          <Section title={T.compare}>
            <div role="status">
              <Stats cols={3}>
                {methods.map((m, i) => (
                  <Stat key={m} label={T[m]}>
                    {num(comparisons[i].error)}
                  </Stat>
                ))}
                <Stat label={T.selected}>{current.size}</Stat>
                <Stat label={T.inner}>{num(current.errors[current.size])}</Stat>
                <Stat label={T.outer}>{num(current.error)}</Stat>
              </Stats>
              <p>
                {T.winner} · {ids(current.models[current.size].ids)}
              </p>
            </div>
            <p>{T.selectMath}</p>
            <M>{String.raw`X=(a+2b,b,a+c,d,e)`}</M>
            <M>{String.raw`y=a+0.65\varepsilon`}</M>
            <p>{T.design}</p>
            <h3 className="type-eyebrow">{T.choices}</h3>
            <Stats>
              <Stat label="CV">{current.size}</Stat>
              <Stat label="Cp">{current.cp}</Stat>
              <Stat label="AIC">{current.aic}</Stat>
              <Stat label="BIC">{current.bic}</Stat>
            </Stats>
            <p>{T.criteria}</p>
            <M>{String.raw`C_p=RSS/\hat\sigma^2+2d-n`}</M>
            <M>{String.raw`L=n\log(RSS/n)`}</M>
            <M>{String.raw`AIC=L+2d,\quad BIC=L+d\log n`}</M>
          </Section>
        ) : (
          <Section title={T.winner}>
            <div role="status">
              <Stats>
                {[T.global, T.local].map((label, i) => (
                  <Stat key={label} label={label + ' · MSE'}>
                    {num(scores[i])} · x{1 + (i ? runs[0].splits[fold - 1].local : runs[0].global)}
                  </Stat>
                ))}
              </Stats>
            </div>
            <p>{T.leakMath}</p>
            <M>{String.raw`MSE=\frac1n\sum_i(y_i-\hat y_i)^2`}</M>
          </Section>
        )}
      </Panel>
    </>
  )
}

type LessonProps = { header: (load: (preset: number) => void) => React.ReactNode }

export default function BiasVar() {
  const t = useT()
  const T = t.biasvar
  const [mode, setMode] = useState<Mode>('fit')
  const header: LessonProps['header'] = (load) => (
    <>
      <Explainer
        key={mode}
        id={'biasvar-' + mode}
        content={T[`${mode}Plain`]}
        actions={[() => load(1), () => load(2)]}
      />
      <div className="shrink-0">
        <Segmented
          label={T.mode}
          value={mode}
          options={modes.map((value) => ({ value, label: T[value] }))}
          onChange={setMode}
        />
      </div>
    </>
  )
  return mode === 'fit' || mode === 'cv' ? (
    <Curves key={mode} cv={mode === 'cv'} header={header} />
  ) : (
    <Selection key={mode} select={mode === 'select'} header={header} />
  )
}
