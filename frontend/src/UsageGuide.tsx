import { useEffect, useId, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { AnimatedCaption } from './AnimatedCaption'
import { WaveCharacter } from './WaveCharacter'
import type { IceStage } from './FreezeEffect'
import { captionScale } from './captionScale'

const topics = ['声量', '話速', '沈黙'] as const

const volumes = [
  ['かなり小さい', '文字が消えそうなほど薄くなり、音波くんは不安そうな顔に。', 3, 'worried'],
  ['やや小さい', '薄いグレーの文字に葉っぱが付き、音波くんも控えめに笑います。', 7, 'shy'],
  ['普通', '白い文字に黒い縁が付き、音波くんはにっこり笑います。', 25, 'smile'],
  ['やや大きい', '黄色い文字が少し揺れ、音波くんは驚いて口を開けます。', 44, 'surprised'],
  ['かなり大きい', '集中線とともに赤い文字が大きく揺れ、音波くんもびっくりして震えます。', 75, 'shocked'],
] as const
const speeds = [
  ['かなり遅い', '文字が横に大きく伸びて亀が登場。音波くんは眠そうにまばたきします。', 24, 'sleepy'],
  ['やや遅い', '文字が少し横に伸び、音波くんは眠そうな顔になります。', 24, 'sleepy'],
  ['普通', '文字が元の幅に戻り、音波くんも笑顔に戻ります。', 25, 'smile'],
  ['やや速い', '文字にスピード線が付き、チーターが走ります。音波くんは焦って汗をかきます。', 24, 'rushed'],
  ['かなり速い', '文字に残像が付き、チーターが疾走。音波くんは目を回して左右に揺れます。', 24, 'dizzy'],
] as const
const pauses = [
  ['通常', '話している間はいつもの字幕が表示され、音波くんも笑顔です。', 25, 'smile'],
  ['1秒', '字幕に霜が付き始め、音波くんはキョロキョロします。', 0, 'listening'],
  ['3秒', '字幕が凍り、話速の測定も一時停止。音波くんは周りを見回します。', 0, 'listening'],
  ['5秒', '凍った字幕に雪が降り、音波くんは話し始めるのを待ちます。', 0, 'listening'],
  ['発話再開', 'もう一度話すと氷が割れ、音波くんも笑顔に戻ります。', 25, 'smile'],
] as const

const stages: (IceStage | undefined)[] = [undefined, 'frost', 'frozen', 'snow']

// 各シーンの選択肢と表示時間。声量と話速は途中で普通に戻して違いを見せる。
const sequences = {
  声量: [2, 1, 0, 2, 3, 4, 2],
  話速: [2, 1, 0, 2, 3, 4, 2],
  沈黙: [0, 1, 2, 3, 4],
}
type Topic = keyof typeof sequences
const examples = { 声量: volumes, 話速: speeds, 沈黙: pauses }

function Demo({ topic }: { topic: Topic }) {
  const reduced = useReducedMotion()
  const sequence = sequences[topic]
  const items = examples[topic]
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(!reduced)
  const [manual, setManual] = useState<number | null>(null)
  const [replay, setReplay] = useState(0)
  const [thawing, setThawing] = useState(false)
  const choice = manual ?? sequence[step]
  const ended = step === sequence.length - 1

  useEffect(() => {
    if (!playing || ended) return
    const delay = topic === '沈黙' ? [1000, 2000, 2000, 2500][step] : 2600
    const timer = window.setTimeout(() => setStep(step + 1), delay)
    return () => window.clearTimeout(timer)
  }, [topic, step, playing, ended])

  useEffect(() => {
    if (!thawing) return
    const timer = window.setTimeout(() => setThawing(false), 650)
    return () => window.clearTimeout(timer)
  }, [thawing, replay])

  function select(index: number) {
    setPlaying(false)
    setManual(index)
    setThawing(topic === '沈黙' && index === 4)
    setReplay(n => n + 1)
  }

  function togglePlayback() {
    if (manual !== null || ended) {
      setThawing(false)
      setManual(null)
      setStep(0)
      setPlaying(true)
    } else {
      setPlaying(!playing)
    }
  }

  const [, , volume, expression] = thawing ? pauses[2] : items[choice]
  const control = manual !== null ? '通し再生' : ended ? 'もう一度見る' : playing ? '一時停止' : '再生'

  return (
    <>
      <div className="guide-playback">
        <strong>{items[choice][0]}</strong>
        <button onClick={togglePlayback}>
          <span aria-hidden="true">{playing && !ended ? 'Ⅱ' : '▶'}</span> {control}
        </button>
      </div>
      <p aria-live={playing ? 'off' : 'polite'}>{items[choice][1]}</p>
      <div className="guide-stage speech">
        <AnimatedCaption confirmed="" interim={topic}
          scale={topic === '声量' ? captionScale(volumes[choice][0]) : 1}
          speedLabel={topic === '話速' ? speeds[choice][0] : undefined}
          ice={topic === '沈黙' ? (thawing ? 'frozen' : stages[choice]) : undefined} />
        <WaveCharacter key={replay} volume={volume} expression={expression} />
      </div>
      <div className="guide-options" role="group" aria-label={topic + 'の例'}>
        {items.map(([label], i) => (
          <button key={label} aria-pressed={choice === i} onClick={() => select(i)}>{label}</button>
        ))}
      </div>
    </>
  )
}

function CaptionGuide() {
  const [topic, setTopic] = useState<Topic>('声量')
  return (
    <>
      <div className="mode-switch" role="tablist" aria-label="字幕の変化">
        {topics.map((item, i) => (
          <button key={item} role="tab" id={'guide-' + i} aria-controls="guide-demo"
            aria-selected={topic === item} tabIndex={topic === item ? 0 : -1}
            onClick={() => setTopic(item)}
            onKeyDown={event => {
              if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
              event.preventDefault()
              const next = (i + (event.key === 'ArrowRight' ? 1 : -1) + topics.length) % topics.length
              setTopic(topics[next])
              document.getElementById('guide-' + next)?.focus()
            }}>{item}</button>
        ))}
      </div>
      <div role="tabpanel" id="guide-demo" aria-labelledby={'guide-' + topics.indexOf(topic)}>
        <Demo topic={topic} key={topic} />
      </div>
      <small>マイク不要。下の例を選ぶと自動再生が止まります。</small>
    </>
  )
}

export function HelpTip({ label, children }: { label: string; children: string }) {
  const id = useId()
  return (
    <>
      <button type="button" className="help-trigger" aria-label={label + 'の説明'}
        aria-describedby={id} popoverTarget={id}>?</button>
      <span id={id} popover="auto" className="help-bubble">{children}</span>
    </>
  )
}

export function UsageGuide() {
  const dialog = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className="guide-open" aria-haspopup="dialog" onClick={() => {
        setOpen(true)
        dialog.current?.showModal()
      }}>
        <span aria-hidden="true">▶</span> 字幕の見方
      </button>
      <dialog className="guide usage-guide" ref={dialog} aria-label="字幕の見方" onClose={() => setOpen(false)}>
        <div className="guide-heading">
          <strong>字幕の見方</strong>
          <button aria-label="閉じる" onClick={() => dialog.current?.close()}>×</button>
        </div>
        {open && <CaptionGuide />}
      </dialog>
    </>
  )
}
