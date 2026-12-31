import { adjustVolume, createVolumeAverage } from '../volume'
import { useEffect, useRef, useState } from 'react'

type Status = 'idle' | 'requesting' | 'active' | 'error'

type Session = {
  stream?: MediaStream
  context?: AudioContext
  source?: MediaStreamAudioSourceNode
  analyser?: AnalyserNode
  frame?: number
}

function release(session: Session) {
  if (session.frame !== undefined) cancelAnimationFrame(session.frame)
  session.stream?.getTracks().forEach(track => track.stop())
  session.source?.disconnect()
  session.analyser?.disconnect()
  if (session.context && session.context.state !== 'closed') {
    void session.context.close().catch(error => console.error(error))
  }
}

function errorMessage(error: unknown) {
  if (error instanceof DOMException) {
    switch (error.name) {
      case 'NotAllowedError':
        return 'マイクの使用が許可されていません。ブラウザとOSの設定を確認してください。'
      case 'NotFoundError':
        return 'マイクが見つかりません。接続を確認してください。'
      case 'NotReadableError':
        return 'マイクを使用できません。他のアプリでの使用状況を確認してください。'
    }
  }
  return '音声入力を開始できませんでした。マイクの設定を確認してください。'
}

// 入力を0〜100の相対値に変換するための暫定倍率。
const displayGain = 2

function relativeLevel(samples: Float32Array) {
  let sum = 0
  for (const sample of samples) sum += sample * sample
  const rms = Math.sqrt(sum / samples.length)
  return Math.min(100, Math.round(rms * displayGain * 100))
}

export function useMicrophone(sensitivity = 100) {
  const current = useRef<Session | null>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [averageVolume, setAverageVolume] = useState(0)
  const [volume, setVolume] = useState(0)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => () => {
    if (current.current) release(current.current)
    current.current = null
  }, [])

  function stopMicrophone() {
    if (current.current) release(current.current)
    current.current = null
    setVolume(0)
    setAverageVolume(0)
    setStatus('idle')
    setError(null)
  }

  async function startMicrophone() {
    if (current.current) return
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioContext) {
      setStatus('error')
      setError('PC版ChromeでHTTPSまたはlocalhostから開いてください。')
      return
    }

    const session: Session = {}
    current.current = session
    setStatus('requesting')
    setError(null)

    function fail(message: string) {
      if (current.current !== session) return
      stopMicrophone()
      setError(message)
      setStatus('error')
    }

    try {
      session.stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      // 許可待ちの間に停止・再開始された場合は古い入力だけを解放する。
      if (current.current !== session) {
        release(session)
        return
      }
      const track = session.stream.getAudioTracks()[0]
      const onEnded = () => fail('マイク入力が終了しました。接続を確認してください。')
      if (!track || track.readyState === 'ended') return onEnded()
      track.onended = onEnded

      const context = new AudioContext()
      session.context = context
      await context.resume()
      if (current.current !== session) return

      const source = context.createMediaStreamSource(session.stream)
      session.source = source
      const analyser = context.createAnalyser()
      session.analyser = analyser
      source.connect(analyser)
      const samples = new Float32Array(analyser.fftSize)
      const average = createVolumeAverage()
      let lastUpdate = -Infinity

      function measure(time: number) {
        if (current.current !== session) return
        if (time - lastUpdate >= 1000 / 30) {
          analyser.getFloatTimeDomainData(samples)
          const level = relativeLevel(samples)
          setVolume(level)
          setAverageVolume(average(time, level))
          lastUpdate = time
        }
        session.frame = requestAnimationFrame(measure)
      }

      setStatus('active')
      session.frame = requestAnimationFrame(measure)
    } catch (cause) {
      fail(errorMessage(cause))
    }
  }

  return {
    status, error, startMicrophone, stopMicrophone,
    rawVolume: volume,
    volume: adjustVolume(volume, sensitivity),
    averageVolume: adjustVolume(averageVolume, sensitivity),
  }
}
