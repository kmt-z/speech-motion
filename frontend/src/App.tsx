import { useState } from 'react'
import { AnimatedCaption } from './AnimatedCaption'
import { captionScale } from './captionScale'
import { useMicrophone } from './hooks/useMicrophone'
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
  showCaptions: boolean
  speaking: boolean
  paused: boolean
  silenceSeconds: number
  volumeAdvice: string
  scale: number | null
}

function Transcript({
  showCaptions, speaking, paused, silenceSeconds, volumeAdvice, scale,
}: TranscriptProps) {
  const { status, confirmed, interim } = useSpeechRecognition()
  const speed = useSpeechSpeed(confirmed, interim, speaking, paused)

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

function App() {
  const [showCaptions, setShowCaptions] = useState(true)
  const { status, volume, averageVolume, error, startMicrophone, stopMicrophone } = useMicrophone()
  const silence = useSilence(status === 'active', volume)
  const { pack, detail, install, retry } = useJapanesePack()
  const feedback = silence.state === '音声入力あり' ? classifyVolume(averageVolume) : null
  const volumeAdvice = feedback?.advice ?? ''
  const canStop = status === 'requesting' || status === 'active'

  return (
    <main className="mic-test" lang="ja">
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
      <section className="speech" aria-label="日本語音声認識">
        {pack === 'ready' && status === 'active' ? (
          <Transcript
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
        <button type="button" disabled={canStop} onClick={startMicrophone}>
          マイク開始
        </button>
        <button type="button" disabled={!canStop} onClick={stopMicrophone}>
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
