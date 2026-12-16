// 実機で測った相対値に基づく暫定基準。沈黙と声量で下限を共有する。
export const quietLevel = 2

export function classifyVolume(level: number) {
  if (level < quietLevel) return null
  if (level < 10) return { label: 'かなり小さい', advice: 'もう少し声を出してみよう' }
  if (level < 25) return { label: 'やや小さい', advice: '少し声を大きくしてみよう' }
  if (level < 60) return { label: '目安の範囲内', advice: '' }
  if (level < 80) return { label: 'やや大きい', advice: '少し声を抑えてみよう' }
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
