import { memo } from 'react'

// 末尾の文字と一緒に折り返す。線は文字の背面に描く。
export const SpeedLines = memo(function SpeedLines() {
  return (
    <svg className="speed-lines" viewBox="0 0 120 84" aria-hidden="true">
      <path d="M12 12H108 M3 41H95 M30 70H102" stroke="#102958" strokeWidth="8" />
      <path d="M12 12H108 M3 41H95 M30 70H102" stroke="#65edff" strokeWidth="4" />
      <path className="speed-extra" d="M26 25H116 M8 55H94 M54 81H110" stroke="#ffcc29" strokeWidth="6" />
    </svg>
  )
})
