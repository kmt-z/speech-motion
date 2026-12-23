import { memo, useLayoutEffect, useRef, useState, type ReactElement } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { FreezeEffect, type IceStage } from './FreezeEffect'
import { FastEffect } from './FastEffect'
import { SlowEffect } from './SlowEffect'
import { SpeedLines } from './SpeedDrop'
import { LoudEffect } from './LoudEffect'
import { emptyCaption, updateCaption, volumeEmoji, type Caption } from './captionScale'

type Props = { confirmed: string; interim: string; scale: number | null; speedLabel?: string; ice?: IceStage }

const segmenter = new Intl.Segmenter('ja', { granularity: 'grapheme' })

// 文字単位で折り返し、濁点や絵文字の組み合わせは分割しない。
function letters(text: string) {
  return Array.from(segmenter.segment(text), ({ segment }) => segment)
}

function tilt(size: number) {
  if (size >= 2) return -6
  if (size > 1) return -3
  return size < 1 ? 3 : 0
}

function VolumeMark({ emoji }: { emoji: '🍃' | '💥' }) {
  const reduced = useReducedMotion()
  const leaf = emoji === '🍃'
  return (
    <motion.span
      className="caption-mark"
      aria-hidden="true"
      initial={reduced ? false : { scale: 0.3, rotate: -24 }}
      animate={reduced ? { scale: 1, rotate: 0 } : leaf
        ? { scale: 1, rotate: [-24, 18, -12, 0], y: [0, -10, -4, 0] }
        : { scale: [0.3, 1.25, 1], rotate: [-24, 10, 0] }}
      transition={{ duration: leaf ? 0.72 : 0.32, ease: 'easeOut' }}
    >{emoji}</motion.span>
  )
}

// 末尾の文字と絵文字はまとめて次の行に送る。
function withMark(chars: ReactElement[], emoji: ReturnType<typeof volumeEmoji>, fixed: boolean) {
  if (!emoji || !chars.length) return chars
  return (
    <>
      {chars.slice(0, -1)}
      <span className="caption-ending">
        {chars.at(-1)}
        {fixed
          ? <span className="caption-mark" aria-hidden="true">{emoji}</span>
          : <VolumeMark key={emoji} emoji={emoji} />}
      </span>
    </>
  )
}

const FixedText = memo(function FixedText({ parts }: { parts: Caption['fixed'] }) {
  return parts.map((part, index) => {
    const emoji = volumeEmoji(part.scale, parts[index - 1]?.scale)
    const chars = letters(part.text).map((letter, i, group) => (
      <span key={i} className="caption-letter" style={{ rotate: `${tilt(part.scale)}deg` }}>
        {index === parts.length - 1 && i === group.length - 1 && <SpeedLines />}
        <span className="speed-glyph">{letter}</span>
      </span>
    ))
    return (
      <span key={index} data-scale={part.scale} style={{ fontSize: `${part.scale}em` }}>
        {withMark(chars, emoji, true)}
      </span>
    )
  })
})

export const AnimatedCaption = memo(function AnimatedCaption({ confirmed, interim, scale, speedLabel, ice }: Props) {
  const pace = speedLabel === 'かなり速い' ? 'fastest'
    : speedLabel === 'やや速い' ? 'fast'
    : speedLabel === 'やや遅い' ? 'slow'
    : speedLabel === 'かなり遅い' ? 'slowest' : undefined
  const stage = confirmed || interim ? ice : undefined
  const fast = pace === 'fast' || pace === 'fastest'
  const box = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const content = useRef<HTMLDivElement>(null)
  const [state, setState] = useState(() => ({
    confirmed, interim, caption: updateCaption(emptyCaption, confirmed, interim, scale),
  }))
  const { caption } = state
  if (confirmed !== state.confirmed || interim !== state.interim) {
    setState({ confirmed, interim, caption: updateCaption(caption, confirmed, interim, scale) })
  } else if (scale !== null && scale !== caption.lastScale) {
    setState({ confirmed, interim, caption: { ...caption, lastScale: scale } })
  }

  useLayoutEffect(() => {
    const element = box.current
    if (!element || !content.current) return
    const follow = () => { element.scrollTop = element.scrollHeight }
    follow()
    const observer = new ResizeObserver(follow)
    observer.observe(content.current)
    return () => observer.disconnect()
  }, [confirmed, interim, pace])

  return (
    <div className="caption-stage" data-ice={stage}>
      <LoudEffect scale={scale} />
      <div className="caption" data-pace={pace} ref={box} aria-label="リアルタイム字幕">
        <div ref={content}>
          <FixedText parts={caption.fixed} />
          {caption.pending.map((part, index) => {
            const live = index === caption.pending.length - 1
            const shake = live && !reduced && scale !== null && scale > 1
              ? (scale === 2 ? 3 : 1.25) : 0
            const size = live ? caption.lastScale : part.scale
            const previous = caption.pending[index - 1] ?? caption.fixed.at(-1)
            const emoji = volumeEmoji(size, previous?.scale)
            return (
              <motion.span key={index} data-scale={size}
                initial={false}
                animate={{ fontSize: `${size}em` }}
                transition={{ duration: reduced ? 0 : 0.14 }}
              >
                {withMark(letters(part.text).map((letter, i, group) => (
                  <motion.span
                    key={i + letter}
                    className="caption-letter"
                    initial={reduced || (fast && live) ? false : {
                      scale: size < 1 ? 1.24 : 0.35,
                      rotate: size > 1 ? 9 : -5,
                    }}
                    animate={{
                      scale: 1,
                      rotate: tilt(size),
                      x: shake ? [0, -shake, shake, -shake / 2, 0] : 0,
                    }}
                    transition={reduced
                      ? { duration: 0 }
                      : {
                        default: { type: 'spring', stiffness: 460, damping: size < 1 ? 32 : 20 },
                        x: shake
                          ? { duration: 0.22, repeat: Infinity, ease: 'linear' }
                          : { duration: 0.08 },
                      }
                    }
                  >
                    {live && i === group.length - 1 && <SpeedLines />}
                    <span className="speed-glyph" data-dash={live && fast ? pace : undefined}>{letter}</span>
                  </motion.span>
                )), emoji, false)}
              </motion.span>
            )
          })}
          {!confirmed && !interim && '話してみてください'}
        </div>
      </div>
      <AnimatePresence>
        {pace === 'slowest' && (confirmed || interim) && <SlowEffect key="slow" />}
        {fast && (confirmed || interim) && <FastEffect key="fast" sprint={pace === 'fastest'} />}
      </AnimatePresence>
      <FreezeEffect stage={stage} />
    </div>
  )
})
