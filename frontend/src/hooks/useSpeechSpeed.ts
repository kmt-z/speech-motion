import { useEffect, useRef, useState } from 'react'

// 字幕の文字数を使った推定値。境界は実機検証用の暫定値。
const bands = [
  { min: 270, label: 'かなり速い', advice: '一呼吸おいて話してみよう' },
  { min: 220, label: 'やや速い', advice: '少しゆっくり話してみよう' },
  { min: 170, label: '目安の範囲内', advice: 'いいペースです！' },
  { min: 130, label: 'やや遅い', advice: '少しゆっくりめです' },
  { min: 0, label: 'かなり遅い', advice: 'もう少しテンポを上げてみよう' },
]

const windowMs = 10_000
const warmupMs = 5_000

function count(text: string) {
  return Array.from(text.replace(/[\s\p{P}]/gu, '')).length
}

export function useSpeechSpeed(
  confirmed: string,
  interim: string,
  speaking: boolean,
  paused: boolean,
) {
  const [rate, setRate] = useState<number | null>(null)
  const start = useRef<number | null>(null)
  const history = useRef<{ time: number; total: number }[]>([])
  const baseline = useRef(0)
  // 認識途中の文字が確定しても、合計が変わらなければ加算しない。
  const total = count(confirmed) + count(interim)

  useEffect(() => {
    if (paused || start.current === null) {
      history.current = []
      start.current = null
      if (paused || !speaking) {
        baseline.current = total
        return
      }
      start.current = performance.now()
    }
    const samples = history.current
    if (samples.at(-1)?.total !== total) {
      samples.push({ time: performance.now(), total })
    }
  }, [total, speaking, paused])

  useEffect(() => {
    if (paused) return
    const timer = window.setInterval(() => {
      if (start.current === null) return
      const now = performance.now()
      const duration = Math.min(windowMs, now - start.current)
      const samples = history.current
      while (samples.length && samples[0].time <= now - windowMs) {
        baseline.current = samples.shift()!.total
      }
      const chars = (samples.at(-1)?.total ?? baseline.current) - baseline.current
      setRate(duration < warmupMs || chars <= 0 ? null : Math.round(chars * 60_000 / duration))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [paused])

  if (paused && rate !== null) setRate(null)
  if (paused || rate === null) return null
  const band = bands.find(item => rate >= item.min)!
  return { rate, label: band.label, advice: band.advice }
}
