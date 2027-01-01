import { useCallback, useLayoutEffect, useRef, useState } from 'react'

export function usePracticeTimer(started: boolean, suspended: boolean) {
  const start = useRef<number | null>(null)
  const accumulated = useRef(0)
  const [seconds, setSeconds] = useState(0)

  const elapsedMs = useCallback(() => {
    const current = start.current === null ? 0 : performance.now() - start.current
    return accumulated.current + current
  }, [])

  useLayoutEffect(() => {
    function update() {
      setSeconds(Math.floor(elapsedMs() / 1000))
    }

    // 計測した区間だけをミリ秒で足し、一時停止ごとの端数も残す。
    accumulated.current = started ? elapsedMs() : 0
    start.current = started && !suspended ? performance.now() : null
    update()
    if (start.current === null) return
    const timer = window.setInterval(update, 250)
    return () => window.clearInterval(timer)
  }, [started, suspended, elapsedMs])

  return { seconds, elapsedMs }
}

// 空欄は0として扱い、合計0秒や小数は受け付けない。
export function customLimit(minutes: string, seconds: string) {
  if (!/^\d*$/.test(minutes) || !/^\d*$/.test(seconds) || Number(seconds) >= 60) return null
  const total = Number(minutes) * 60 + Number(seconds)
  return Number.isSafeInteger(total) && total > 0 ? total : null
}

export function timerDisplay(elapsed: number, limit: number) {
  const remaining = limit - elapsed
  const overtime = limit > 0 && remaining < 0
  const value = limit ? Math.abs(remaining) : elapsed
  const minutes = String(Math.floor(value / 60)).padStart(2, '0')
  const seconds = String(value % 60).padStart(2, '0')
  return {
    label: !limit ? '練習時間' : overtime ? '超過' : remaining === 0 ? '時間終了' : '残り',
    time: `${overtime ? '＋' : ''}${minutes}:${seconds}`,
    tone: !limit || remaining > 30 ? 'normal' : remaining > 10 ? 'warning' : 'urgent',
  }
}
