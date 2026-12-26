import { useCallback, useLayoutEffect, useRef, useState } from 'react'

export function usePracticeTimer(active: boolean) {
  const start = useRef<number | null>(null)
  const [seconds, setSeconds] = useState(0)

  useLayoutEffect(() => {
    // 更新が遅れても、開始時刻との差から実際の経過秒数を求める。
    function update() {
      if (start.current !== null) {
        setSeconds(Math.floor((performance.now() - start.current) / 1000))
      }
    }

    if (!active) {
      update()
      start.current = null
      return
    }

    start.current = performance.now()
    update()
    const timer = window.setInterval(update, 250)
    return () => window.clearInterval(timer)
  }, [active])

  const elapsedMs = useCallback(() => start.current === null ? 0 : performance.now() - start.current, [])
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
