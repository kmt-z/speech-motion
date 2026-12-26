import { timerDisplay } from './hooks/usePracticeTimer'
import { percent, type Report } from './practiceReport.ts'

const clock = (seconds: number) => timerDisplay(seconds, 0).time
const duration = (ms: number) => ms > 0 && ms < 100 ? '0.1秒未満' : (ms / 1000).toFixed(1) + '秒'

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
      <svg viewBox={`0 0 ${values.length} 100`} preserveAspectRatio="none" aria-label={title} role="img">
        <path d={bars} stroke="currentColor" strokeWidth=".9" />
      </svg>
      <div><span>00:00</span><span>{end}</span></div>
    </figure>
  )
}

export function PracticeReport({ report: r, reset }: { report: Report; reset: () => void }) {
  const end = r.elapsed ? clock(r.elapsed) : '1秒未満'
  return (
    <main className="mic-test" lang="ja">
      <article className="practice-report">
        <h1>練習結果</h1>
        <p>練習時間 <strong>{end}</strong> {r.limit
          ? `設定 ${clock(r.limit)} 超過 ${clock(Math.max(0, r.elapsed - r.limit))}`
          : '自由練習'}</p>
        <h2>声量</h2>
        {r.volume === null ? <p>声量を測定できませんでした。</p> : (
          <>
            <p>平均 {r.volume.toFixed(1)} / 100（発声中の相対値）</p>
            {r.distribution.map(({ label, ms }) => (
              <div className="level-share" key={label}>
                {label}<meter aria-label={label} value={ms} max={r.voiceMs} />
                {percent(ms, r.voiceMs)}
              </div>
            ))}
            <Chart values={r.series.map(s => s.volume)} max={100} title="声量の変化" end={end} />
          </>
        )}
        <h2>話す速さ</h2>
        {r.speed === null ? <p>話速は未測定です。音声認識の状態を確認し、5秒以上続けて話してみよう。</p> : (
          <>
            <p>平均 {Math.round(r.speed)}文字/分 早口 {duration(r.fastMs)}</p>
            <Chart values={r.series.map(s => s.speed)} max={300} title="推定話速（文字/分）" end={end} />
          </>
        )}
        {(r.volume !== null || r.speed !== null) && <p>グラフは1秒ごとの平均です。空白は測定できなかった区間です。</p>}
        <h2>沈黙</h2>
        <p>3秒以上の沈黙 {r.pauses}回 最長 {duration(r.longest)}</p>
        {r.good.length > 0 && <h2>良かったところ</h2>}
        {r.good.map(text => <p key={text}>{text}</p>)}
        <h2>次の練習で</h2>
        {r.tips.length ? r.tips.map(text => <p key={text}>{text}</p>) : <p>同じ声量を意識して、もう一度話してみよう。</p>}
        <button type="button" onClick={reset}>もう一度練習する</button>
      </article>
    </main>
  )
}
