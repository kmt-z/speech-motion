import { PracticeReport } from './PracticeReport.tsx'
import { usePracticeReport } from './hooks/usePracticeReport'
import type { Pace } from './practiceReport.ts'
import { useEffect, useState } from 'react'
import { AnimatedCaption } from './AnimatedCaption'
import { captionScale } from './captionScale'
import { useMicrophone } from './hooks/useMicrophone'
import { customLimit, timerDisplay, usePracticeTimer } from './hooks/usePracticeTimer'
import { useSilence } from './hooks/useSilence'
import { useJapanesePack, useSpeechRecognition } from './hooks/useSpeechRecognition'
import { useSpeechSpeed } from './hooks/useSpeechSpeed'
import { classifyVolume } from './volume'
import './App.css'

const packLabels = {
  checking: '日本語パックを確認中',
  missing: '日本語パックが必要です。ダウンロードにはインターネット接続が必要です。',
  installing: '日本語パックを導入中',
  unsupported: 'この環境では日本語の端末内認識を利用できません。',
  failed: '日本語パックの状態を確認できませんでした。',
  installFailed: '日本語パックを導入できませんでした。接続を確認し、再確認してください。',
  ready: '準備完了',
}

type TranscriptProps = {
  onSpeed: (pace: Pace) => void
  showCaptions: boolean
  speaking: boolean
  paused: boolean
  silenceSeconds: number
  volumeAdvice: string
  scale: number | null
}

function Transcript({
  onSpeed, showCaptions, speaking, paused, silenceSeconds, volumeAdvice, scale,
}: TranscriptProps) {
  const { status, confirmed, interim } = useSpeechRecognition()
  const speed = useSpeechSpeed(confirmed, interim, speaking, paused)

  const rate = speed?.rate
  const label = speed?.label
  useEffect(() => {
    onSpeed(rate && label ? { rate, label } : null)
    return () => onSpeed(null)
  }, [rate, label, onSpeed])

  return (
    <>
      {/* 非表示中も字幕の履歴と発声時の文字サイズを保持する。 */}
      <div hidden={!showCaptions}>
        <AnimatedCaption
          confirmed={confirmed}
          interim={interim}
          scale={scale}
          speedLabel={speed?.label}
          ice={silenceSeconds >= 5 ? 'snow' : paused ? 'frozen' : silenceSeconds >= 1 ? 'frost' : undefined}
        />
      </div>
      {(volumeAdvice || speed) && <p><strong>{volumeAdvice || speed?.advice}</strong></p>}
      {speed ? (
        <p>{`推定話速：${speed.rate}文字/分（${speed.label}）`}</p>
      ) : (
        <p>{paused ? '話速：一時停止中' : '話速：測定中'}</p>
      )}
      <p role="status">{`音声認識：${status}`}</p>
    </>
  )
}

const labels = {
  idle: '停止中',
  requesting: '使用許可を確認中',
  active: '使用中',
  error: 'エラー',
}

function PracticeTimer({ elapsed, limit }: { elapsed: number; limit: number }) {
  const { label, time, tone } = timerDisplay(elapsed, limit)
  return (
    <span className="practice-timer" role="timer" data-tone={tone}>
      {label} <strong>{time}</strong>
    </span>
  )
}

function App() {
  const [mode, setMode] = useState('0')
  const [minutes, setMinutes] = useState('3')
  const [seconds, setSeconds] = useState('00')
  const limit = mode === 'custom' ? customLimit(minutes, seconds) : Number(mode)
  const [showCaptions, setShowCaptions] = useState(true)
  const { status, volume, averageVolume, error, startMicrophone, stopMicrophone } = useMicrophone()
  const silence = useSilence(status === 'active', volume)
  const { pack, detail, install, retry } = useJapanesePack()
  const feedback = silence.state === '音声入力あり' ? classifyVolume(averageVolume) : null
  const volumeAdvice = feedback?.advice ?? ''
  const canStop = status === 'requesting' || status === 'active'

  const active = status === 'active'
  const { seconds: elapsed, elapsedMs } = usePracticeTimer(active)
  const { report, reset, onSpeed, finish } = usePracticeReport(active, volume, averageVolume, elapsedMs)

  function stop() {
    if (active && limit !== null) finish(limit)
    stopMicrophone()
  }

  if (report) return <PracticeReport report={report} reset={reset} />

  return (
    <main className="mic-test" lang="ja">
      <div className="practice-controls">
        <label className="caption-toggle">
          字幕
          <input
            type="checkbox"
            role="switch"
            checked={showCaptions}
            onChange={event => setShowCaptions(event.currentTarget.checked)}
          />
          <span aria-hidden="true">{showCaptions ? 'ON' : 'OFF'}</span>
        </label>
        <div className="time-settings">
          <label>
            時間
            <select value={mode} disabled={canStop} onChange={event => setMode(event.target.value)}>
              <option value="0">自由練習</option>
              {[1, 3, 5, 10].map(n => <option key={n} value={n * 60}>{n}分</option>)}
              <option value="custom">カスタム</option>
            </select>
          </label>
          {mode === 'custom' && (
            <>
              <label>
                <input inputMode="numeric" disabled={canStop} value={minutes}
                  onChange={event => setMinutes(event.target.value)} />
                分
              </label>
              <label>
                <input inputMode="numeric" disabled={canStop} value={seconds}
                  onChange={event => setSeconds(event.target.value)} />
                秒
              </label>
            </>
          )}
        </div>
        {limit === null ? (
          <span role="alert">分と秒は半角数字で、秒は0〜59、合計1秒以上にしてください。</span>
        ) : (
          <PracticeTimer elapsed={canStop ? elapsed : 0} limit={limit} />
        )}
      </div>
      <section className="speech" aria-label="日本語音声認識">
        {pack === 'ready' && status === 'active' ? (
          <Transcript
            onSpeed={onSpeed}
            showCaptions={showCaptions}
            speaking={silence.state === '音声入力あり'}
            silenceSeconds={silence.seconds}
            paused={silence.state === '長時間の沈黙'}
            volumeAdvice={volumeAdvice}
            scale={captionScale(feedback?.label)}
          />
        ) : (
          <>
            {showCaptions && <p className="caption">ここに字幕が表示されます</p>}
            <p role="status">{`音声認識：${packLabels[pack]}`}</p>
          </>
        )}
        {pack === 'missing' && (
          <button type="button" onClick={install}>日本語パックをダウンロード</button>
        )}
        {detail && <p role="alert">{detail}</p>}
        {(pack === 'failed' || pack === 'installFailed') && (
          <button type="button" onClick={retry}>再確認</button>
        )}
      </section>
      <div>
        <button type="button" disabled={canStop || limit === null} onClick={startMicrophone}>
          マイク開始
        </button>
        <button type="button" disabled={!canStop} onClick={stop}>
          停止
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <h1>マイク入力テスト</h1>
      <p role="status">{`マイクの状態：${labels[status]}`}</p>
      <label htmlFor="level">{`入力レベル（相対値）：${volume} / 100`}</label>
      <meter id="level" min="0" max="100" value={volume} />
      <p>{`声量（0.5秒平均）：${feedback?.label ?? '—'}`}</p>
      {pack !== 'ready' && volumeAdvice && <p>{volumeAdvice}</p>}
      <p>{`沈黙状態：${silence.state}`}</p>
      <p>{`沈黙時間：${silence.seconds.toFixed(1)}秒`}</p>
      <p>日本語の音声認識は端末内で行います。音声は外部に送信しません。</p>
    </main>
  )
}

export default App
