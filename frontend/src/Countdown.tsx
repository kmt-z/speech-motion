import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { DotTimer } from './DotTimer'
import { WaveCharacter } from './WaveCharacter'

type Props = {
  onComplete: () => void
  onCancel: () => void
}

export function Countdown({ onComplete, onCancel }: Props) {
  const [remaining, setRemaining] = useState(3)
  const reduced = useReducedMotion()

  useEffect(() => {
    // マイクの準備完了後に開始。キャンセル・切断時は予約した処理を破棄する。
    const timers = [
      window.setTimeout(() => setRemaining(2), 1000),
      window.setTimeout(() => setRemaining(1), 2000),
      window.setTimeout(() => setRemaining(0), 3000),
      window.setTimeout(onComplete, 3550),
    ]
    return () => timers.forEach(timer => window.clearTimeout(timer))
  }, [onComplete])

  return (
    <main className="countdown">
      <div className="countdown-face" role="status" aria-atomic="true">
        <motion.div key={remaining} initial={reduced ? false : { scale: 0.72 }}
          animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 16 }}>
          {remaining ? <DotTimer time={String(remaining)} /> : 'START!'}
        </motion.div>
      </div>
      <motion.div className="countdown-wave" key={remaining}
        initial={reduced ? false : { y: 0 }}
        animate={{ y: reduced ? 0 : [0, -16, 0] }} transition={{ duration: 0.4 }}>
        <WaveCharacter happy={!remaining} />
      </motion.div>
      <button onClick={onCancel}>キャンセル</button>
    </main>
  )
}
