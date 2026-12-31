import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { AnimatedCaption } from './AnimatedCaption'
import { WaveCharacter } from './WaveCharacter'
import type { IceStage } from './FreezeEffect'
import { captionScale } from './captionScale'

const pages = ['はじめかた', '声量', '話速', '沈黙'] as const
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

function Instructions() {
  return (
    <ol className="guide-steps">
      <li><strong>練習時間を選ぶ</strong>自由練習では経過時間を表示します。時間を決めるなら1・3・5・10分から選ぶか、「カスタム」で分と秒を入力します。</li>
      <li><strong>マイクを許可してスタート</strong>「練習をはじめる」を押してマイクを許可します。3・2・1・START! の後に計測が始まります。開始前はキャンセルできます。</li>
      <li><strong>字幕を切り替える</strong>ホーム右上か練習中の下部で字幕を切り替えます。OFFでも分析は続きます。字幕と話速の測定には端末内の日本語音声認識が必要です。</li>
      <li><strong>全画面で練習する</strong>対応ブラウザでは練習中の右上に全画面ボタンが出ます。もう一度押すか、Escキーで戻れます。</li>
      <li><strong>終了して結果を読む</strong>設定時間を過ぎても練習は続きます。「終了」を押して、声量・話速のグラフや3秒以上の沈黙回数を確認しましょう。グラフの空白は未測定の区間です。「もう一度練習する」でホームに戻ります。</li>
    </ol>
  )
}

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

export function UsageGuide() {
  const dialog = useRef<HTMLDialogElement>(null)
  // 閉じたらデモを取り外し、タイマーとアニメーションも停止する。
  const [page, setPage] = useState<number | null>(null)
  useEffect(() => {
    if (dialog.current) dialog.current.scrollTop = 0
  }, [page])
  const topic = page === null ? null : pages[page]
  const last = page === pages.length - 1

  return (
    <>
      <button className="guide-open" aria-haspopup="dialog"
        onClick={() => {
          setPage(0)
          dialog.current?.showModal()
        }}><span aria-hidden="true">▶</span> 使い方を見る</button>
      <dialog className="guide" ref={dialog} aria-label="使い方ガイド" onClose={() => setPage(null)}>
        <div className="guide-heading">
          <strong>使い方ガイド</strong>
          <button aria-label="閉じる" onClick={() => dialog.current?.close()}>×</button>
        </div>
        {page !== null && (
          <>
            <div aria-live="polite">
              <h2><span>0{page + 1}</span>{pages[page]}</h2>
            </div>
            {topic === 'はじめかた' ? (
              <>
                <p className="guide-intro">「次へ」でマイクを使わずに体験できます。好きな例を選ぶと自動再生が止まります。</p>
                <Instructions />
              </>
            ) : topic && <Demo topic={topic} key={topic} />}
            <footer>
              <button disabled={page === 0} onClick={() => setPage(page - 1)}>戻る</button>
              <span aria-label={`${pages.length}ページ中${page + 1}ページ目`}>
                {page + 1} / {pages.length}
              </span>
              <button onClick={() => last ? dialog.current?.close() : setPage(page + 1)}>
                {last ? '完了' : '次へ'}
              </button>
            </footer>
          </>
        )}
      </dialog>
    </>
  )
}
