import { useId } from 'react'
import { motion, useReducedMotion } from 'motion/react'

type Expression = 'smile' | 'shy' | 'worried' | 'surprised' | 'shocked'
  | 'rushed' | 'dizzy' | 'sleepy' | 'listening' | 'happy'

function Eyes({ mood }: { mood: Expression }) {
  switch (mood) {
    case 'happy':
      return <path d="M194 144q7-16 14 0m24 0q7-16 14 0" />
    case 'shocked':
      return <path d="M192 129l18 18m0-18-18 18m38-18 18 18m0-18-18 18" />
    case 'sleepy':
      return <path className="sleepy-eyes" d="M191 139q10 11 20 0m18 0q10 11 20 0" />
    case 'dizzy':
      return [201, 239].map(x => (
        <path key={x} className="spiral" strokeWidth="4.5"
          d={`M${x} 139c4-6 9 3 2 6c-10 4-15-11-5-16c14-7 24 12 12 22`} />
      ))
    case 'listening':
    case 'worried':
      return <>
        {mood === 'worried' && <path d="M189 119q11 1 17-8m28 0q6 9 17 8" />}
        {[202, 238].map(x => (
          <g key={x}>
            <ellipse cx={x} cy="139" rx="15" ry="17" fill="white" strokeWidth="3" />
            <circle className="pupil" cx={x} cy="140" r={mood === 'worried' ? 12 : 8} fill="currentColor" stroke="none" />
            {mood === 'worried' && <circle cx={x - 4} cy="136" r="4" fill="white" stroke="none" />}
          </g>
        ))}
      </>
    default:
      return <>
        {mood === 'rushed' && <path d="M190 120l16-7m28 0 16 7" />}
        <g fill="currentColor" stroke="none">
          <ellipse cx="201" cy="139" rx="6.5" ry="11" />
          <ellipse cx="239" cy="139" rx="6.5" ry="11" />
        </g>
      </>
  }
}

function Mouth({ mood }: { mood: Expression }) {
  switch (mood) {
    case 'worried':
      return <path d="M208 176q12-13 24 0" />
    case 'shy':
      return <path d="M209 163q11 12 22 0" />
    case 'listening':
    case 'sleepy':
      return <ellipse cx="220" cy="169" rx="6" ry="8" fill="currentColor" stroke="none" />
    case 'shocked':
    case 'surprised':
      return <ellipse cx="220" cy="173" rx="12" ry={mood === 'shocked' ? 20 : 14} fill="currentColor" />
    case 'dizzy':
    case 'rushed':
      return <path d="M202 172q6-14 12-5t12 0t12 5" />
    default:
      return <g stroke="none">
        <path fill="currentColor" d="M204 160Q204 157 209 158Q220 160 231 158Q236 157 236 160C234 193 206 193 204 160" />
        <path fill="#ff8060" d="M210 177Q220 168 230 177Q220 189 210 177" />
      </g>
  }
}

type Props = { volume?: number; happy?: boolean; expression?: Expression }

export function WaveCharacter({ volume, happy = false, expression = 'smile' }: Props) {
  const mood = happy ? 'happy' : expression
  const reduced = useReducedMotion()
  const id = useId()
  const energy = volume === undefined ? 1 : Math.min(1.25, Math.sqrt(volume / 36))
  return (
    <motion.svg className="wave" data-mood={mood}
      initial={false} animate={{ y: happy && !reduced ? [0, -18, 0] : 0 }}
      transition={{ duration: 0.45 }} viewBox="0 0 440 330" aria-hidden="true">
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
      <g className="wave-face" color="#201009" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round">
        <Eyes mood={mood} />
        <Mouth mood={mood} />
        {mood === 'rushed' && <path className="wave-drop" fill="#5cdcff" stroke="#056ba1" strokeWidth="3"
          d="M269 90q-27 33 0 39q26-4 0-39Z" />}
      </g>
      <g stroke="#ff6410" strokeWidth="10" fill="none" strokeLinecap="round" opacity={energy}>
        <path d="M39 117q-23 23-9 49M22 98q-29 29-14 72M401 117q23 23 9 49M418 98q29 29 14 72" />
      </g>
    </motion.svg>
  )
}
