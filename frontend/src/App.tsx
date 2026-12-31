import { MicTest } from './MicTest'
import { HelpTip, UsageGuide } from './UsageGuide'
import { Countdown } from './Countdown'
import { DotTimer } from './DotTimer'
import { WaveCharacter } from './WaveCharacter'
import { PracticeReport } from './PracticeReport.tsx'
import { usePracticeReport } from './hooks/usePracticeReport'
import type { Pace } from './practiceReport.ts'
import { useCallback, useEffect, useEffectEvent, useRef, useState, type RefObject } from 'react'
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

// 目安からのずれが同じなら声量を優先し、表情と一言アドバイスをそろえる。
function reaction(scale: number | null, silence: number, speed?: string) {
  if (silence >= 1) return 'listening'
  if (scale === 0.5) return 'worried'
  if (scale === 2) return 'shocked'
  if (speed === 'かなり速い') return 'dizzy'
  if (speed === 'かなり遅い') return 'sleepy'
  if (scale === 0.75) return 'shy'
  if (scale === 1.5) return 'surprised'
  if (speed === 'やや速い') return 'rushed'
  if (speed === 'やや遅い') return 'sleepy'
  return 'smile'
}

type TranscriptProps = {
  onSpeed: (pace: Pace) => void
  showCaptions: boolean
  speaking: boolean
  suspended: boolean
  paused: boolean
  silenceSeconds: number
  volume: number
  volumeAdvice: string
  scale: number | null
}

function Transcript({
  onSpeed, showCaptions, speaking, suspended, paused, silenceSeconds, volumeAdvice, volume, scale,
}: TranscriptProps) {
  const { status, confirmed, interim } = useSpeechRecognition(suspended)
  const speed = useSpeechSpeed(confirmed, interim, speaking, paused || suspended)

  const expression = reaction(scale, silenceSeconds, speed?.label)
  const advice = expression === 'listening' ? '自分のペースでどうぞ'
    : ['dizzy', 'sleepy', 'rushed'].includes(expression) ? speed?.advice
    : volumeAdvice || speed?.advice
  const rate = speed?.rate
  const label = speed?.label
  useEffect(() => {
    onSpeed(rate && label ? { rate, label } : null)
    return () => onSpeed(null)
  }, [rate, label, onSpeed])

  return (
    <>
      {/* 非表示中も字幕の履歴と発声時の文字サイズを保持する。 */}
      <div className="stage-slot" hidden={!showCaptions}>
        {!confirmed && !interim && <p className="prompt">話してみよう</p>}
        <AnimatedCaption
          confirmed={confirmed}
          interim={interim}
          scale={scale}
          speedLabel={speed?.label}
          ice={silenceSeconds >= 5 ? 'snow' : paused ? 'frozen' : silenceSeconds >= 1 ? 'frost' : undefined}
        />
      </div>
      <div className="coach">
        <WaveCharacter volume={volume} expression={suspended ? 'sleepy' : expression} />
        {suspended ? <strong>一時停止中</strong> : <div>
          <strong>{advice}</strong>
          <p>{speed ? `推定話速 ${speed.rate}文字/分（${speed.label}）` : paused ? '話速 一時停止中' : '話速 測定中'}</p>
          <p role="status">音声認識 {status}</p>
        </div>}
      </div>
    </>
  )
}

function Mic() {
  return <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
    <rect x="8" y="1" width="8" height="14" rx="4" fill="currentColor" />
    <path d="M4 11a8 8 0 0 0 16 0M12 19v3M8 22h8" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
  </svg>
}

function PracticeTimer({ elapsed, limit, active }: { elapsed: number; limit: number; active: boolean }) {
  const { label, time, tone } = timerDisplay(elapsed, limit)
  const alert = active && limit > 0 && elapsed >= limit ? 'ended' : active ? tone : 'normal'
  return (
    <span className="practice-timer" role="timer" data-tone={tone} data-alert={alert}>
      {label} <DotTimer time={time} />
    </span>
  )
}

function FullscreenButton({ target }: { target: RefObject<HTMLDivElement | null> }) {
  const [expanded, setExpanded] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const screen = target.current
    function sync() {
      setExpanded(document.fullscreenElement === screen)
      setFailed(false)
    }

    // Esc やブラウザ側の操作でも、アイコンを実際の表示に合わせる。
    document.addEventListener('fullscreenchange', sync)
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      if (screen && document.fullscreenElement === screen) {
        void document.exitFullscreen().catch(() => {})
      }
    }
  }, [target])

  async function toggle(button: HTMLButtonElement) {
    const screen = target.current
    if (!screen) return
    try {
      if (document.fullscreenElement === screen) {
        await document.exitFullscreen()
      } else {
        await screen.requestFullscreen()
        // 切り替え中に練習が終わった場合も全画面を残さない。
        if (!button.isConnected && document.fullscreenElement === screen) {
          await document.exitFullscreen()
        }
      }
    } catch {
      setFailed(true)
    }
  }

  const label = expanded ? '全画面を解除' : '全画面にする'
  return (
    <div className="fullscreen-control">
      <button type="button" aria-label={label} title={label} onClick={event => toggle(event.currentTarget)}>
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"
            strokeLinejoin="round" d={expanded
              ? 'M3 8h5V3m8 0v5h5M3 16h5v5m8 0v-5h5'
              : 'M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5'} />
        </svg>
      </button>
      {failed && <p role="alert">全画面を切り替えられませんでした。</p>}
    </div>
  )
}

function App() {
  const app = useRef<HTMLDivElement>(null)
  const [mode, setMode] = useState('0')
  const [presentation, setPresentation] = useState(false)
  const [autoStop, setAutoStop] = useState(false)
  const [minutes, setMinutes] = useState('3')
  const [seconds, setSeconds] = useState('00')
  const limit = mode === 'custom' ? customLimit(minutes, seconds) : Number(mode)
  const [showCaptions, setShowCaptions] = useState(true)
  const [sensitivity, setSensitivity] = useState(100)
  const { status, volume, averageVolume, error, startMicrophone, stopMicrophone } = useMicrophone(sensitivity)
  const [started, setStarted] = useState(false)
  const beginPractice = useCallback(() => setStarted(true), [])
  const active = status === 'active' && started
  // マイク再取得中や許可が拒否された場合も、練習の記録は残す。
  const suspended = started && !active
  const silence = useSilence(active, volume)
  const { pack, detail, install, retry } = useJapanesePack()
  const feedback = silence.state === '音声入力あり' ? classifyVolume(averageVolume) : null
  const volumeAdvice = feedback?.advice ?? ''
  const requesting = status === 'requesting'

  const { seconds: elapsed, elapsedMs } = usePracticeTimer(started, suspended)
  const { report, previous, reset, onSpeed, finish } = usePracticeReport(started, suspended, volume, averageVolume, elapsedMs)

  function prepare() {
    setStarted(false)
    void startMicrophone()
  }

  function stop() {
    if (started && limit !== null) finish(limit)
    setStarted(false)
    stopMicrophone()
  }

  const stopAtLimit = useEffectEvent(stop)
  useEffect(() => {
    if (!active || !autoStop || !limit || limit - elapsed > 1) return
    // 最後の1秒だけ終了を予約し、一時停止したら予約を取り消す。
    const remaining = limit * 1000 - elapsedMs()
    const timeout = window.setTimeout(() => stopAtLimit(), Math.max(0, Math.ceil(remaining)))
    return () => window.clearTimeout(timeout)
  }, [active, autoStop, limit, elapsed, elapsedMs])

  const toggle = (
    <label className="caption-toggle">
      字幕
      <input type="checkbox" role="switch" checked={showCaptions}
        onChange={event => setShowCaptions(event.currentTarget.checked)} />
    </label>
  )

  const recognition = (
    <div className="recognition">
      <p role="status">{pack === 'ready' ? '日本語音声認識の準備ができました' : packLabels[pack]}</p>
      {pack === 'missing' && <button onClick={install}>日本語パックをダウンロード</button>}
      {detail && <p role="alert">{detail}</p>}
      {(pack === 'failed' || pack === 'installFailed') && <button onClick={retry}>再確認</button>}
    </div>
  )

  return (
    <div className="app" ref={app}>
      <header>
        <div className="brand">
          <svg width="44" height="38" viewBox="0 0 44 38" aria-hidden="true">
            <path d="M4 15v8m9-14v20m9-25v30m9-25v20m9-14v8" stroke="var(--accent)" strokeWidth="6.5" strokeLinecap="round" />
          </svg>
          Speech Motion
        </div>
        {!started && status !== 'active' && !report && (
          <div className="home-tools">
            {!presentation && toggle}
            {!requesting && <UsageGuide />}
          </div>
        )}
        {started && document.fullscreenEnabled && <FullscreenButton target={app} />}
      </header>
      {report ? <PracticeReport report={report} previous={previous} reset={reset} /> : status === 'active' && !started ? (
        <Countdown onComplete={beginPractice} onCancel={stop} />
      ) : started ? (
        <main className={presentation ? 'practice presentation' : 'practice'}>
          <div className="status-line">
            <strong>{suspended ? '一時停止中' : presentation ? '本番モード' : '練習中'}</strong>
            <PracticeTimer elapsed={elapsed} limit={limit ?? 0} active={active} />
          </div>
          {/* 本番中も話速の計測を続けるため、Transcript は残す。 */}
          <section className="speech" hidden={presentation} aria-label="日本語音声認識">
            {pack === 'ready' ? (
              <Transcript suspended={suspended} onSpeed={onSpeed} showCaptions={showCaptions}
                speaking={silence.state === '音声入力あり'} silenceSeconds={silence.seconds}
                paused={silence.state === '長時間の沈黙'} volumeAdvice={volumeAdvice}
                volume={volume} scale={captionScale(feedback?.label)} />
            ) : (
              <div className="coach">
                <WaveCharacter volume={volume} expression={suspended ? 'sleepy' : reaction(captionScale(feedback?.label), silence.seconds)} />
                <div><strong>{volumeAdvice}</strong>{recognition}</div>
              </div>
            )}
          </section>
          {suspended ? (
            <div role="status" className="pause-status">
              {error || (requesting ? 'マイクの使用許可を確認中' : 'マイクと計測を停止しています')}
            </div>
          ) : !presentation && <div className="live-stats">
            <span>声量 {feedback?.label ?? '—'}</span>
            <span>{silence.state} {silence.seconds.toFixed(1)}秒</span>
          </div>}
          <div className="toolbar">
            {!presentation && <div className="mic"><Mic />
              <div className="meter" role="meter" aria-label="マイク入力レベル" aria-valuenow={volume}
                aria-valuemin={0} aria-valuemax={100} title={suspended ? 'マイク停止中' : `マイク使用中 ${volume} / 100`}>
                <div style={{ width: volume + '%' }} />
              </div>
            </div>}
            {!presentation && toggle}
            <button className="pause-control" disabled={requesting}
              onClick={suspended ? startMicrophone : stopMicrophone}>
              <span aria-hidden="true">{suspended ? '▶' : 'Ⅱ'}</span>
              {suspended ? '再開' : '一時停止'}
            </button>
            <button className="end" onClick={stop}>終了</button>
          </div>
        </main>
      ) : (
        <main className="home">
          <div className="hero">
            <WaveCharacter />
            <p>話し方が、字幕に現れる。</p>
          </div>
          <section className="settings">
            <div className="mode-switch" role="group" aria-label="モード選択">
              <button disabled={requesting} aria-pressed={!presentation}
                onClick={() => setPresentation(false)}>練習モード</button>
              <button disabled={requesting} aria-pressed={presentation}
                onClick={() => setPresentation(true)}>本番モード</button>
              <HelpTip label="本番モード">字幕やアドバイスを隠し、タイマーを大きく表示します。音声分析は続きます。</HelpTip>
            </div>
            <h1>練習時間</h1>
            <DotTimer time={limit === null ? '--:--' : timerDisplay(0, limit).time} />
            <div className="presets" role="group" aria-label="練習時間">
              {[0, 1, 3, 5, 10].map(n => (
                <button key={n} disabled={requesting} aria-pressed={mode === String(n * 60)}
                  onClick={() => setMode(String(n * 60))}>{n ? n + '分' : '自由'}</button>
              ))}
            </div>
            <button className="custom" disabled={requesting} aria-pressed={mode === 'custom'}
              onClick={() => setMode('custom')}>
              <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M2 14L14 2l4 4L6 18H2zM11 5l4 4" stroke="currentColor" fill="none" strokeWidth="2" />
              </svg>カスタム
            </button>
            {mode === 'custom' && (
              <div className="fields">
                <label><input inputMode="numeric" disabled={requesting} value={minutes}
                  onChange={event => setMinutes(event.target.value)} />分</label>
                <label><input inputMode="numeric" disabled={requesting} value={seconds}
                  onChange={event => setSeconds(event.target.value)} />秒</label>
              </div>
            )}
            {limit === null && <p role="alert">半角数字で秒は0〜59、合計1秒以上にしてください。</p>}
            {mode !== '0' && (
              <div className="auto-stop">
                <label className="caption-toggle">
                  時間になったら自動終了する
                  <input type="checkbox" role="switch" disabled={requesting} checked={autoStop}
                    onChange={event => setAutoStop(event.currentTarget.checked)} />
                </label>
                <HelpTip label="自動終了">ONなら時間になると結果を表示します。OFFなら「終了」を押すまで超過時間を測ります。</HelpTip>
              </div>
            )}
            {requesting ? (
              <><p role="status">マイクの使用許可を確認中</p><button className="primary" onClick={stop}>キャンセル</button></>
            ) : (
              <button className="primary" disabled={limit === null} onClick={prepare}>
                <Mic />{presentation ? '本番をはじめる' : '練習をはじめる'}
              </button>
            )}
            {!requesting && <MicTest reaction={reaction} sensitivity={sensitivity} onChange={setSensitivity} />}
            {error && <p role="alert">{error}</p>}
            {recognition}
            <p className="privacy">音声は端末内で処理し、外部に送信しません。</p>
          </section>
        </main>
      )}
    </div>
  )
}

export default App
