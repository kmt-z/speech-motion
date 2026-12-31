import { useId } from 'react'

export function WaveCharacter({ volume, happy = false }: { volume?: number; happy?: boolean }) {
  const id = useId()
  const energy = volume === undefined ? 1 : Math.min(1.25, Math.sqrt(volume / 36))
  return (
    <svg className="wave" viewBox="0 0 440 330" aria-hidden="true">
      <defs>
        <linearGradient id={id + 'body'}>
          <stop stopColor="#ff7020" />
          <stop offset=".26" stopColor="#ff9122" />
          <stop offset=".65" stopColor="#ff6306" />
          <stop offset=".96" stopColor="#e44200" />
          <stop offset="1" stopColor="#ff7411" />
        </linearGradient>
        <linearGradient id={id + 'light'} x2=".15" y2="1">
          <stop stopColor="#ffd468" stopOpacity=".68" />
          <stop offset=".45" stopColor="#ff8d00" stopOpacity="0" />
          <stop offset=".85" stopColor="#ff5200" stopOpacity=".14" />
          <stop offset="1" stopColor="#902600" stopOpacity=".66" />
        </linearGradient>
        <radialGradient id={id + 'shadow'}>
          <stop stopColor="#782300" stopOpacity=".34" />
          <stop offset="1" stopColor="#c95d13" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="220" cy="306" rx="180" ry="19" fill={`url(#${id}shadow)`} />
      {[0, 4, 1, 3, 2].map(i => {
        const height = i === 2 ? 110 + 132 * energy : 62 + (i % 2 ? 103 : 35) * energy
        return (
          <g key={i} transform={`translate(${220 + (i - 2) * 65} 151)`}>
            {['body', 'light'].map(layer => (
              <rect key={layer} x="-36" y={-height / 2} width="72" height={height}
                rx="36" fill={`url(#${id + layer})`} />
            ))}
          </g>
        )
      })}
      <g fill="#201009">
        {happy ? <path d="M194 144q7-16 14 0m24 0q7-16 14 0" fill="none" stroke="#201009" strokeWidth="7" strokeLinecap="round" /> :
          <><ellipse cx="201" cy="139" rx="6.5" ry="11" /><ellipse cx="239" cy="139" rx="6.5" ry="11" /></>}
        <path d="M204 160Q204 157 209 158Q220 160 231 158Q236 157 236 160C234 193 206 193 204 160" />
        <path fill="#ff8060" d="M210 177Q220 168 230 177Q220 189 210 177" />
      </g>
      <g stroke="#ff6410" strokeWidth="10" fill="none" strokeLinecap="round" opacity={energy}>
        <path d="M39 117q-23 23-9 49M22 98q-29 29-14 72M401 117q23 23 9 49M418 98q29 29 14 72" />
      </g>
    </svg>
  )
}
