// 実機で測った相対値に基づく暫定基準。沈黙と声量で下限を共有する。
export const quietLevel = 2

export const sensitivityRange = { min: 50, max: 150 }

// 補正で沈黙と発声の境界をまたがないようにする。
export function adjustVolume(level: number, sensitivity: number) {
  if (level < quietLevel) return level
  return Math.min(100, Math.max(quietLevel, Math.round(level * sensitivity / 100)))
}

// 100msごとの入力のうち、約2秒以上の発声を必要とする。
// 瞬間的な大きな音に引きずられないよう、中央値を暫定目標の20に合わせる。
export function estimateSensitivity(samples: number[]) {
  const voiced = samples.filter(level => level >= quietLevel).sort((a, b) => a - b)
  if (voiced.length < 20) return null
  const middle = Math.floor(voiced.length / 2)
  const median = (voiced[middle] + voiced[Math.floor((voiced.length - 1) / 2)]) / 2
  const percent = Math.round(100 * 20 / median)
  return Math.max(sensitivityRange.min, Math.min(sensitivityRange.max, percent))
}

export function classifyVolume(level: number) {
  if (level < quietLevel) return null
  if (level < 5) return { label: 'かなり小さい', advice: 'もう少し声を出してみよう' }
  if (level < 10) return { label: 'やや小さい', advice: '少し声を大きくしてみよう' }
  if (level < 40) return { label: '目安の範囲内', advice: '' }
  if (level < 60) return { label: 'やや大きい', advice: '少し声を抑えてみよう' }
  return { label: 'かなり大きい', advice: '力を抜いて声を抑えてみよう' }
}

// マイクを開始するたびに新しい測定窓を作る。
export function createVolumeAverage() {
  const history: { time: number; level: number }[] = []
  return (time: number, level: number) => {
    history.push({ time, level })
    while (history[0].time <= time - 500) history.shift()
    return Math.round(history.reduce((sum, sample) => sum + sample.level, 0) / history.length)
  }
}
