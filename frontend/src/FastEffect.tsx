import { memo } from 'react'
import { motion, useReducedMotion } from 'motion/react'

export const FastEffect = memo(function FastEffect({ sprint }: { sprint: boolean }) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      className="cheetah-track"
      aria-hidden="true"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0 : 0.16 }}
    >
      <motion.div
        key={sprint ? 'sprint' : 'run'}
        initial={{ x: reduced ? '50%' : '100%' }}
        animate={{ x: reduced ? '50%' : sprint ? ['100%', '100%', '85%', '0%'] : '0%' }}
        transition={reduced ? { duration: 0 } : {
          duration: sprint ? 1.35 : 3.2,
          times: sprint ? [0, 0.2, 0.42, 1] : undefined,
          ease: 'linear', repeat: Infinity, repeatDelay: 0.12,
        }}
      >
        <span className={sprint ? 'cheetah sprint' : 'cheetah'}>
          🐆<span className="cheetah-wind">💨</span>
        </span>
      </motion.div>
    </motion.div>
  )
})
