import { memo } from 'react'
import { motion, useReducedMotion } from 'motion/react'

export const SlowEffect = memo(function SlowEffect() {
  const reduced = useReducedMotion()
  return (
    <motion.div
      className="turtle-track"
      aria-hidden="true"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0 : 0.25 }}
    >
      <motion.div
        initial={{ x: reduced ? '50%' : '100%' }}
        animate={{ x: reduced ? '50%' : '0%' }}
        transition={reduced ? { duration: 0 } : {
          duration: 14, ease: 'linear', repeat: Infinity,
        }}
      >
        <motion.span
          animate={reduced ? { y: 0, rotate: 0 } : {
            y: [0, -4, 0, -4, 0], rotate: [-3, 0, 3, 0, -3],
          }}
          transition={reduced ? { duration: 0 } : {
            duration: 1.25, repeat: Infinity, ease: 'easeInOut',
          }}
        >🐢</motion.span>
      </motion.div>
    </motion.div>
  )
})
