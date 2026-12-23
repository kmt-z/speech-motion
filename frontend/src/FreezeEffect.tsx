import { memo } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'

export type IceStage = 'frost' | 'frozen' | 'snow'

// 再描画で雪や破片の位置が変わらないように配置を固定する。
const flakes = Array.from({ length: 18 }, (_, i) => (
  <span key={i} style={{
    left: `${3 + i * 5.5}%`,
    fontSize: 13 + (i * 7) % 17,
    animationDuration: `${4 + i % 4}s`,
    animationDelay: `-${(i * 1.73) % (4 + i % 4)}s`,
  }}>❄</span>
))

export const FreezeEffect = memo(function FreezeEffect({ stage }: { stage?: IceStage }) {
  const reduced = useReducedMotion()
  const frozen = stage === 'frozen' || stage === 'snow'
  return (
    <div className="ice-overlay" aria-hidden="true">
      {stage === 'snow' && <div className="ice-snow">{flakes}</div>}
      {/* 凍結から降雪への切り替えでは破片を飛ばさない。 */}
      <AnimatePresence>
        {frozen && !reduced && (
          <motion.div key="ice" className="ice-shards">
            {Array.from({ length: 18 }, (_, i) => (
              <motion.span
                key={i}
                style={{ left: `${6 + (i * 29) % 87}%`, top: `${28 + (i * 19) % 52}%` }}
                initial={{ opacity: 0 }}
                exit={{
                  opacity: [0, 1, 1, 0],
                  x: (i % 2 ? 1 : -1) * (26 + i * 4),
                  y: [0, -32 - (i % 5) * 14, 145],
                  rotate: (i % 2 ? 1 : -1) * 210,
                  transition: { duration: 0.52 + (i % 4) * 0.06, ease: 'easeIn' },
                }}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
})
