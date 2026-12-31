// 音量の境界値は volume.ts の判定をそのまま使う。
const scales = new Map([
  ['かなり小さい', 0.5],
  ['やや小さい', 0.75],
  ['目安の範囲内', 1],
  ['やや大きい', 1.5],
  ['かなり大きい', 2],
])

export function captionScale(label?: string) {
  return label ? scales.get(label) ?? 1 : null
}

type Part = { text: string; scale: number }

export type Caption = {
  fixed: Part[]
  pending: Part[]
  lastScale: number
}

export const emptyCaption: Caption = { fixed: [], pending: [], lastScale: 1 }

// 既に確定した部分には触れず、認識が書き換えた位置から先だけを更新する。
export function updateCaption(previous: Caption, confirmed: string, interim: string, scale: number | null): Caption {
  const lastScale = scale ?? previous.lastScale
  const fixedLength = previous.fixed.reduce((sum, part) => sum + part.text.length, 0)
  const added = confirmed.slice(fixedLength)
  const text = added + interim
  const parts: Part[] = []
  let offset = 0
  for (const part of previous.pending) {
    const recorded = part === previous.pending.at(-1) ? previous.lastScale : part.scale
    let count = 0
    while (count < part.text.length && part.text[count] === text[offset + count]) count++
    if (count) parts.push({ text: part.text.slice(0, count), scale: recorded })
    offset += count
    if (count !== part.text.length) break
  }
  if (offset < text.length) parts.push({ text: text.slice(offset), scale: lastScale })

  const fixed = added ? [...previous.fixed] : previous.fixed
  const pending: Part[] = []
  let remaining = added.length
  for (const part of parts) {
    if (remaining > 0) fixed.push({ ...part, text: part.text.slice(0, remaining) })
    if (remaining < part.text.length) pending.push({ ...part, text: part.text.slice(remaining) })
    remaining = Math.max(0, remaining - part.text.length)
  }
  return { fixed, pending, lastScale }
}

// 小声同士・大声同士で倍率が変わっても、同じ区間の印は一度だけ。
export function volumeEmoji(size: number, previousSize = 1) {
  if (size < 1 && previousSize >= 1) return '🍃'
  if (size > 1 && previousSize <= 1) return '💥'
  return null
}
