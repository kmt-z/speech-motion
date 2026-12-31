import { HelpTip } from './UsageGuide'
import { useEffect, useEffectEvent, useState, useRef, type ComponentProps } from 'react'
import { captionScale } from './captionScale'
import { useMicrophone } from './hooks/useMicrophone'
import { classifyVolume, estimateSensitivity, quietLevel, sensitivityRange } from './volume'
import { WaveCharacter } from './WaveCharacter'

type Settings = {
  sensitivity: number
  onChange: (percent: number) => void
}

function Calibration({ rawVolume, sensitivity, onChange }: Settings & { rawVolume: number }) {
  const [remaining, setRemaining] = useState(0)
  const [message, setMessage] = useState('')
  const measuring = remaining > 0
  const readLevel = useEffectEvent(() => rawVolume)

  useEffect(() => {
    if (!measuring) return
    const samples: number[] = []
    const timer = window.setInterval(() => {
      samples.push(readLevel())
      setRemaining(5 - Math.floor(samples.length / 10))
      if (samples.length < 50) return
      window.clearInterval(timer)
      const next = estimateSensitivity(samples)
      if (next === null) {
        setMessage('声を十分に検出できませんでした。設定は変えずに、もう一度試せます。')
      } else {
        onChange(next)
        setMessage('調整しました。もう一度話して確かめてみましょう。')
      }
    }, 100)
    function interrupt() {
      if (!document.hidden) return
      window.clearInterval(timer)
      setRemaining(0)
      setMessage('測定を中断しました。もう一度試してください。')
    }
    document.addEventListener('visibilitychange', interrupt)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', interrupt)
    }
  }, [measuring, onChange])

  function change(value: number) {
    setMessage('')
    onChange(value)
  }

  return (
    <div className="calibration">
      <div className="sensitivity">
        <strong>声量の感度 {sensitivity}%
          <HelpTip label="声量の感度">発表時の声に合わせて感度を調整できます。手動調整では、声が小さく判定されるときは右へ、大きく判定されるときは左へ動かしてください。</HelpTip>
        </strong>
        <button disabled={measuring || sensitivity === 100} onClick={() => change(100)}>標準に戻す</button>
      </div>
      <p aria-live="polite">{measuring ? '発表するときの声で話してください。残り' + remaining + '秒'
        : message || '静かな場所で、発表するときの声で5秒間話してください。'}</p>
      <button className="calibrate" onClick={() => {
        setMessage('')
        setRemaining(measuring ? 0 : 5)
      }}>{measuring ? '測定を中止' : '声量を自動調整する'}</button>
      <details>
        <summary>詳細設定（手動調整）</summary>
        <label>
          <input type="range" aria-label="声量の感度" aria-valuetext={sensitivity + '%'}
            {...sensitivityRange} value={sensitivity} disabled={measuring}
            onChange={event => change(event.currentTarget.valueAsNumber)} />
          <span>大きく判定される</span>
          <span>小さく判定される</span>
        </label>
      </details>
      <small>感度はページを更新すると100%に戻ります。</small>
    </div>
  )
}

type Props = Settings & {
  reaction: (scale: number | null, silence: number) => ComponentProps<typeof WaveCharacter>['expression']
}

export function MicTest({ reaction, sensitivity, onChange }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  // 練習とは別の入力セッション。音声認識・タイマー・レポートは起動しない。
  const { status, error, rawVolume, volume, averageVolume, startMicrophone, stopMicrophone } = useMicrophone(sensitivity)
  const active = status === 'active'
  const feedback = volume >= quietLevel ? classifyVolume(averageVolume) : null
  const expression = feedback ? reaction(captionScale(feedback.label), 0) : 'listening'

  function open() {
    dialog.current?.showModal()
    void startMicrophone()
  }

  function close() {
    stopMicrophone()
    dialog.current?.close()
  }

  return (
    <>
      <button className="test-open" aria-haspopup="dialog" onClick={open}>
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 10v4m4.5-9v14M12 2v20m4.5-16v12M21 10v4"
            stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
        マイクテスト
      </button>
      <dialog ref={dialog} className="guide mic-test" aria-label="マイクテスト"
        onCancel={event => { event.preventDefault(); close() }}>
        <div className="guide-heading">
          <strong>マイクテスト</strong>
          <button aria-label="閉じる" onClick={close}>×</button>
        </div>
        <WaveCharacter volume={volume} expression={expression} />
        {active && (
          <div className="meter" role="meter" aria-label="入力レベル"
            aria-valuemin={0} aria-valuemax={100} aria-valuenow={volume}>
            <div style={{ width: volume + '%' }} />
          </div>
        )}
        {error ? (
          <>
            <p role="alert">{error}</p>
            <button className="primary" onClick={startMicrophone}>もう一度試す</button>
          </>
        ) : (
          <>
            <div role="status">
              <strong>{!active ? 'マイクの許可を確認中' : feedback?.label ?? '話してみよう'}</strong>
              <p>{!active ? 'ブラウザでマイクの使用を許可してください。'
                : feedback ? feedback.advice || 'ちょうどいい声量です！'
                : '発表するときの声で、ひとこと話してみてください。'}</p>
            </div>
            {active && <Calibration rawVolume={rawVolume} sensitivity={sensitivity} onChange={onChange} />}
            <button className="primary" onClick={close}>{active ? 'テスト終了' : 'キャンセル'}</button>
          </>
        )}
        <small>録音は保存しません。練習時間や結果にも含まれません。</small>
      </dialog>
    </>
  )
}
