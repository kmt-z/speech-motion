import { quietLevel } from '../volume'
import { useEffect, useState } from 'react'

// 実機で調整する暫定値。時間は秒単位。
const silenceSeconds = 1
const longSilenceSeconds = 3

export function useSilence(active: boolean, volume: number) {
  const quiet = active && volume < quietLevel
  const [tenths, setTenths] = useState(0)

  // 次の無音区間に前回の時間を持ち越さない。
  if (!quiet && tenths !== 0) setTenths(0)

  useEffect(() => {
    if (!quiet) return
    const start = performance.now()
    const timer = window.setInterval(() => {
      setTenths(Math.floor((performance.now() - start) / 100))
    }, 100)
    return () => window.clearInterval(timer)
  }, [quiet])

  const seconds = tenths / 10
  if (!active) return { state: '未計測', seconds: 0 }
  if (!quiet) return { state: '音声入力あり', seconds: 0 }
  if (seconds >= longSilenceSeconds) return { state: '長時間の沈黙', seconds }
  if (seconds >= silenceSeconds) return { state: '沈黙中', seconds }
  return { state: '計測中', seconds }
}
