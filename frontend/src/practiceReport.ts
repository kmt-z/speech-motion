import { classifyVolume, quietLevel } from './volume.ts'

export type Pace = { rate: number; label: string } | null
const levels = ['かなり小さい', 'やや小さい', '目安の範囲内', 'やや大きい', 'かなり大きい']

// 時刻は開始からのミリ秒。更新回数に左右されないよう、各値が続いた時間で重み付けする。
export function createReport() {
  const distribution = levels.map(label => ({ label, ms: 0 }))
  const series: { volume: number | null; speed: number | null }[] = []
  let previous = 0
  let level: number | null = null
  let pace: Pace = null
  let quietStart: number | null = 0
  let longest = 0
  let pauses = 0
  let voiceMs = 0
  let volumeSum = 0
  let speedMs = 0
  let speedSum = 0
  let fastMs = 0
  let steadyMs = 0

  function endQuiet(time: number) {
    if (quietStart === null) return
    const duration = time - quietStart
    longest = Math.max(longest, duration)
    if (duration >= 3000) pauses++
    quietStart = null
  }

  function advance(time: number) {
    const ms = time - previous
    if (ms <= 0) return
    const label = level === null ? null : classifyVolume(level)?.label
    if (level !== null && label) {
      voiceMs += ms
      volumeSum += level * ms
      distribution.find(item => item.label === label)!.ms += ms
    }
    if (pace && quietStart === null) {
      speedMs += ms
      speedSum += pace.rate * ms
      if (pace.label === 'やや速い' || pace.label === 'かなり速い') fastMs += ms
      if (pace.label === '目安の範囲内') steadyMs += ms
    }
    previous = time
  }

  let lastVoice = 0, lastVolume = 0, lastSpeed = 0, lastRate = 0
  function sample(time: number) {
    advance(time)
    series.push({
      volume: voiceMs > lastVoice ? (volumeSum - lastVolume) / (voiceMs - lastVoice) : null,
      speed: speedMs > lastSpeed ? (speedSum - lastRate) / (speedMs - lastSpeed) : null,
    })
    lastVoice = voiceMs
    lastVolume = volumeSum
    lastSpeed = speedMs
    lastRate = speedSum
  }

  function update(time: number) {
    while ((series.length + 1) * 1000 <= time) sample((series.length + 1) * 1000)
    advance(time)
  }

  return {
    volume(time: number, raw: number, average: number) {
      update(time)
      if (raw < quietLevel) {
        quietStart ??= time
        level = null
      } else {
        endQuiet(time)
        level = average
      }
    },
    speed(time: number, value: Pace) {
      update(time)
      pace = value
    },
    pause(time: number) {
      update(time)
      // 停止前後の短い間を、ひと続きの長い沈黙として数えない。
      endQuiet(time)
      level = null
      pace = null
    },
    finish(time: number, limit: number) {
      update(time)
      if (time > series.length * 1000) sample(time)
      endQuiet(time)
      const good: string[] = []
      const tips: string[] = []
      const normal = distribution[2].ms
      if (normal) good.push(`声量が目安の範囲に入った時間は、発声中の${percent(normal, voiceMs)}です。`)
      if (steadyMs) good.push(`話速が目安に入った時間は、話速を測れた時間の${percent(steadyMs, speedMs)}です。`)
      if (!voiceMs) tips.push('マイクの位置を確認して、もう一度話してみよう。')
      else if (normal < voiceMs) {
        const low = distribution[0].ms + distribution[1].ms
        tips.push(low >= voiceMs - normal - low ? '小さくなったところは、少し声を大きくしてみよう。' : '大きくなったところは、少し力を抜いてみよう。')
      }
      if (fastMs) tips.push('早口になったところは、文の終わりで一呼吸おいてみよう。')
      if (pauses) tips.push('長い間があったところは、次の話題の出だしを決めておこう。')
      if (limit && time >= (limit + 1) * 1000) tips.push('設定時間に収まるように、伝えたい要点を絞ってみよう。')
      return {
        elapsed: Math.floor(time / 1000), limit, series, good, tips,
        pauses, longest, fastMs, distribution, voiceMs,
        volume: voiceMs ? volumeSum / voiceMs : null,
        speed: speedMs ? speedSum / speedMs : null,
      }
    },
  }
}

export function percent(part: number, total: number) {
  return total ? (part / total * 100).toFixed(1) + '%' : '—'
}

export type Report = ReturnType<ReturnType<typeof createReport>['finish']>
