import { useRef, type ComponentProps } from 'react'
import { captionScale } from './captionScale'
import { useMicrophone } from './hooks/useMicrophone'
import { classifyVolume, quietLevel } from './volume'
import { WaveCharacter } from './WaveCharacter'

type Props = {
  reaction: (scale: number | null, silence: number) => ComponentProps<typeof WaveCharacter>['expression']
}

export function MicTest({ reaction }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  // 練習とは別の入力セッション。音声認識・タイマー・レポートは起動しない。
  const { status, error, volume, averageVolume, startMicrophone, stopMicrophone } = useMicrophone()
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
            <button className="primary" onClick={close}>{active ? 'テスト終了' : 'キャンセル'}</button>
          </>
        )}
        <small>録音は保存しません。練習時間や結果にも含まれません。</small>
      </dialog>
    </>
  )
}
