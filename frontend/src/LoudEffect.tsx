import { memo } from 'react'
import { motion, useReducedMotion } from 'motion/react'

// 中央は字幕のために空け、外周から長短の集中線を伸ばす。
const rays = Array.from({ length: 56 }, (_, i) => (
  <path
    key={i}
    transform={`rotate(${i * 360 / 56})`}
    d={`M-11 -590 L0 -${[265, 400, 345, 435][i % 4]} L11 -590Z`}
    fill={i % 3 ? '#ff9024' : '#192b49'}
  />
))

const burst = 'M55 307 168 247 75 124 264 166 232 54 397 126 471 22 550 135 737 48 695 161 916 100 811 237 964 290 786 327 897 466 670 401 702 534 530 436 408 527 373 425 153 505 218 372Z'
const star = 'M0 -37 Q4 -4 29 0 Q4 4 0 37 Q-4 4 -29 0 Q-4 -4 0 -37Z'

export const LoudEffect = memo(function LoudEffect({ scale }: { scale: number | null }) {
  const active = scale === 2
  const reduced = useReducedMotion()
  return (
    <div className="loud-effect" aria-hidden="true">
      <motion.div
        initial={false}
        animate={{ opacity: active ? 1 : 0, scale: active || reduced ? 1 : 0.72 }}
        transition={reduced ? { duration: 0 } : active
          ? { opacity: { duration: 0.1 }, scale: { type: 'spring', stiffness: 310, damping: 18 } }
          : { delay: 0.18, duration: 0.24, ease: 'easeOut' }}
      >
        <svg viewBox="0 0 1000 560" preserveAspectRatio="none" width="100%" height="100%">
          <g transform="translate(500 280) scale(1 0.56)">{rays}</g>
          <g stroke="#192b49" strokeWidth="8" strokeLinejoin="round">
            <path d={burst} fill="#ff8325" transform="translate(0 12)" />
            <path d={burst} fill="#ffda31" />
            <path d={burst} fill="#fff3a7" stroke="none" transform="translate(95 53) scale(.81)" />
            <path d={star} transform="translate(125 190)" fill="white" />
            <path d={star} transform="translate(826 395) scale(1.2)" fill="#ffdf26" />
            <path d={star} transform="translate(883 355) scale(.6)" fill="white" />
          </g>
        </svg>
      </motion.div>
    </div>
  )
})
