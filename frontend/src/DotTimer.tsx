import { memo } from 'react'

// 5列×7行の各行をビットで表す。細い画面でも数字の縦横比を保つ。
const digits = [
  [14,17,17,17,17,17,14], [4,12,4,4,4,4,14], [14,17,1,2,4,8,31],
  [30,1,1,14,1,1,30], [2,6,10,18,31,2,2], [31,16,16,30,1,1,30],
  [14,16,16,30,17,17,14], [31,1,2,4,8,8,8], [14,17,17,14,17,17,14],
  [14,17,17,15,1,1,14],
]

export const DotTimer = memo(function DotTimer({ time }: { time: string }) {
  const width = time.length * 6 - 1 - (time.includes(':') ? 4 : 0)
  let x = 0
  const dots = Array.from(time, char => {
    const colon = char === ':'
    const rows = colon ? [0,0,16,0,16,0,0] : char === '＋' ? [0,4,4,31,4,4,0] :
      char === '-' ? [0,0,0,31,0,0,0] : digits[Number(char)]
    const start = x
    x += colon ? 2 : 6
    return rows.map((row, y) => [16,8,4,2,1].map((bit, i) =>
      row & bit ? <circle key={i} cx={start + i + .5} cy={y + .5} r=".445" /> : null))
  })
  return <svg className="digits" role="img" aria-label={time} viewBox={`0 0 ${width} 7`} fill="currentColor">{dots}</svg>
})
