import { HelpTip } from './UsageGuide'
import { useState } from 'react'
import { DotTimer } from './DotTimer'
import type { ReportSummary } from './hooks/usePracticeReport'
import { WaveCharacter } from './WaveCharacter'
import { timerDisplay } from './hooks/usePracticeTimer'
import { percent, type Report } from './practiceReport.ts'

const clock = (seconds: number) => timerDisplay(seconds, 0).time
const duration = (ms: number) => ms > 0 && ms < 100 ? '0.1秒未満' : (ms / 1000).toFixed(1) + '秒'

function ReportBar({ value, max }: { value: number; max: number }) {
  return (
    <span className="report-bar" aria-hidden="true">
      <span style={{ width: value / max * 100 + '%' }} />
    </span>
  )
}

function Chart({ values, max, title, end }: {
  values: (number | null)[]; max: number; title: string; end: string
}) {
  const ceiling = values.reduce<number>((high, value) => Math.max(high, value ?? 0), max)
  const bars = values.map((value, i) => value === null ? '' :
    `M${i + 0.5} 100v-${100 * value / ceiling}`).join('')
  if (!bars) return null
  return (
    <figure>
      <figcaption>{title}（0〜{Math.ceil(ceiling)}）</figcaption>
      <svg className="graph" viewBox={`0 0 ${values.length} 100`} preserveAspectRatio="none" aria-label={title} role="img">
        <path d={bars} stroke="currentColor" strokeWidth=".9" />
      </svg>
      <div><span>00:00</span><span>{end}</span></div>
    </figure>
  )
}

function Comparison({ previous, current }: { previous: ReportSummary; current: ReportSummary }) {
  function row(title: string, key: keyof ReportSummary) {
    const before = previous[key]
    const after = current[key]
    const digits = key === 'volume' ? 1 : 0
    const display = (value: number | null) => {
      if (value === null) return '―'
      if (key === 'elapsed') return value ? clock(value) : '1秒未満'
      return value.toFixed(digits)
    }
    // 表示した値同士の差を使い、丸めによるずれを防ぐ。
    let change = '―'
    if (before !== null && after !== null) {
      const diff = Number(after.toFixed(digits)) - Number(before.toFixed(digits))
      change = (diff > 0 ? '+' : '') + diff.toFixed(digits) + (key === 'elapsed' ? '秒' : '')
    }
    const max = Math.max(1, before ?? 0, after ?? 0, key === 'volume' ? 100 : 0)
    function bar(label: string, value: number | null) {
      return (
        <div className="comparison-bar">
          <span>{label}</span>
          {value === null ? <small>未測定</small> : <ReportBar value={value} max={max} />}
          <strong>{display(value)}</strong>
        </div>
      )
    }
    return (
      <section>
        <h2>{title}<span aria-label={'前回との差 ' + change}>{change}</span></h2>
        {bar('前回', before)}
        {bar('今回', after)}
      </section>
    )
  }

  return (
    <div className="comparison">
      {row('練習時間', 'elapsed')}
      {row('平均声量（/100）', 'volume')}
      {row('平均話速（文字/分）', 'speed')}
      {row('3秒以上の沈黙（回）', 'pauses')}
    </div>
  )
}

export function PracticeReport({ report: r, previous, reset }: {
  report: Report; previous: ReportSummary | null; reset: () => void
}) {
  const [tab, setTab] = useState(0)
  return (
    <main className="report-view">
      {previous && (
        <div className="mode-switch" role="tablist" aria-label="練習結果">
          {['今回の結果', '前回との比較'].map((title, index) => (
            <button key={title} role="tab" id={'report-tab-' + index}
              aria-controls="report-panel" aria-selected={tab === index}
              tabIndex={tab === index ? 0 : -1} onClick={() => setTab(index)}
              onKeyDown={event => {
                if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
                event.preventDefault()
                const next = 1 - index
                setTab(next)
                document.getElementById('report-tab-' + next)?.focus()
              }}>
              {title}
            </button>
          ))}
        </div>
      )}
      <div id="report-panel" role={previous ? 'tabpanel' : undefined}
        aria-labelledby={previous ? 'report-tab-' + tab : undefined}>
        {previous && tab === 1
          ? <Comparison previous={previous} current={r} />
          : <CurrentReport report={r} />}
      </div>
      <button className="primary" onClick={reset}>もう一度練習する</button>
    </main>
  )
}

function CurrentReport({ report: r }: { report: Report }) {
  const end = r.elapsed ? clock(r.elapsed) : '1秒未満'
  return (
    <div className="results">
      <section className="summary">
        <h1>練習結果</h1>
        <DotTimer time={clock(r.elapsed)} />
        <p>{!r.elapsed && '1秒未満 ・ '}{r.limit
          ? `設定 ${clock(r.limit)} 超過 ${clock(Math.max(0, r.elapsed - r.limit))}`
          : '自由練習'}</p>
        <WaveCharacter happy />
        <div className="advice">
          {r.good.length > 0 && <h2>良かったところ</h2>}
          {r.good.map(text => <p key={text}>{text}</p>)}
          <h2>次の練習で</h2>
          {r.tips.length ? r.tips.map(text => <p key={text}>{text}</p>) : <p>同じ声量を意識して、もう一度話してみよう。</p>}
        </div>
      </section>
      <article className="practice-report">
        <h2>
          <span>平均声量<HelpTip label="平均声量">話している間の声の大きさを0〜100で表した平均値です。100点満点の評価ではありません。マイクの位置や感度によっても変わります。</HelpTip></span>
          <span>{r.volume !== null && r.volume.toFixed(1) + ' / 100'}</span>
        </h2>
        {r.volume === null ? <p>声量を測定できませんでした。</p> : (
          <>
            <p>発声中の相対値</p>
            {r.distribution.map(({ label, ms }) => (
              <div className="level-share" key={label}>
                {label}<ReportBar value={ms} max={r.voiceMs} />
                <span>{percent(ms, r.voiceMs)}</span>
              </div>
            ))}
            <Chart values={r.series.map(s => s.volume)} max={100} title="声量の変化" end={end} />
          </>
        )}
        <h2>
          <span>平均話速<HelpTip label="平均話速">音声認識から推定した、1分あたりの平均文字数です。5秒以上続けて話すと測定できます。</HelpTip></span>
          <span>{r.speed !== null && Math.round(r.speed) + ' 文字/分'}</span>
        </h2>
        {r.speed === null ? <p>話速は未測定です。音声認識の状態を確認し、5秒以上続けて話してみよう。</p> : (
          <>
            <p>早口 {duration(r.fastMs)}</p>
            <Chart values={r.series.map(s => s.speed)} max={300} title="推定話速（文字/分）" end={end} />
          </>
        )}
        {(r.volume !== null || r.speed !== null) && <p>グラフは1秒ごとの平均です。空白は測定できなかった区間です。</p>}
        <h2>沈黙</h2>
        <p>3秒以上の沈黙 {r.pauses}回 最長 {duration(r.longest)}</p>
      </article>
    </div>
  )
}
