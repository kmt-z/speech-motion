import { useMicrophone } from './hooks/useMicrophone'
import { useSilence } from './hooks/useSilence'
import './App.css'

const labels = {
  idle: '停止中',
  requesting: '使用許可を確認中',
  active: '使用中',
  error: 'エラー',
}

function App() {
  const { status, volume, error, startMicrophone, stopMicrophone } = useMicrophone()
  const silence = useSilence(status === 'active', volume)
  const canStop = status === 'requesting' || status === 'active'

  return (
    <main className="mic-test" lang="ja">
      <h1>マイク入力テスト</h1>
      <p role="status">{`マイクの状態：${labels[status]}`}</p>
      <label htmlFor="level">{`入力レベル（相対値）：${volume} / 100`}</label>
      <meter id="level" min="0" max="100" value={volume} />
      <p>{`沈黙状態：${silence.state}`}</p>
      <p>{`沈黙時間：${silence.seconds.toFixed(1)}秒`}</p>
      <div>
        <button type="button" disabled={canStop} onClick={startMicrophone}>
          マイク開始
        </button>
        <button type="button" disabled={!canStop} onClick={stopMicrophone}>
          停止
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
    </main>
  )
}

export default App
