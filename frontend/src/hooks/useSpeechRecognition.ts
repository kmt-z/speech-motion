import { useEffect, useRef, useState } from 'react'

const options = { langs: ['ja-JP'], processLocally: true }

interface LocalRecognition {
  lang: string
  processLocally: boolean
  continuous: boolean
  interimResults: boolean
  onstart: (() => void) | null
  onresult: ((event: SpeechRecognitionEvent) => void) | null
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null
  onend: (() => void) | null
  start(): void
  abort(): void
}

interface RecognitionAPI {
  new (): LocalRecognition
  available(request: typeof options): Promise<string>
  install?(request: typeof options): Promise<boolean>
}

type SpeechWindow = Window & {
  SpeechRecognition?: RecognitionAPI
  webkitSpeechRecognition?: RecognitionAPI
}

const browser = window as SpeechWindow
const Recognition = [browser.SpeechRecognition, browser.webkitSpeechRecognition].find(
  api => api && 'processLocally' in api.prototype && typeof api.available === 'function',
)

type Pack = 'checking' | 'ready' | 'missing' | 'installing' | 'unsupported' | 'failed' | 'installFailed'

function describeFailure(cause: unknown) {
  return cause instanceof Error || cause instanceof DOMException
    ? cause.name + ' — ' + cause.message
    : String(cause)
}

export function useJapanesePack() {
  const [detail, setDetail] = useState('')
  const [pack, setPack] = useState<Pack>('checking')

  useEffect(() => {
    if (pack !== 'checking') return
    let cancelled = false
    let timer: number

    async function check() {
      try {
        const result = await Recognition?.available(options)
        if (cancelled) return
        if (result === 'downloading') {
          timer = window.setTimeout(check, 1500)
        } else if (result === 'available') {
          setPack('ready')
        } else if (result === 'downloadable' && Recognition?.install) {
          setPack('missing')
        } else {
          setPack('unsupported')
        }
      } catch (cause) {
        if (cancelled) return
        setDetail(describeFailure(cause))
        setPack('failed')
      }
    }

    timer = window.setTimeout(check, 0)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [pack])

  async function install() {
    if (!Recognition?.install || pack !== 'missing') return
    setPack('installing')
    try {
      const installed = await Recognition.install(options)
      setPack(installed ? 'checking' : 'installFailed')
    } catch (cause) {
      setDetail(describeFailure(cause))
      setPack('installFailed')
    }
  }

  function retry() {
    setDetail('')
    setPack('checking')
  }

  return { pack, detail, install, retry }
}

const messages: Record<string, string> = {
  'not-allowed': '音声認識の使用が許可されていません。',
  'service-not-allowed': '端末内認識の使用が制限されています。',
  'audio-capture': '音声認識用のマイク入力を取得できません。',
  'language-not-supported': '日本語パックを確認してページを再読み込みしてください。',
}

export function useSpeechRecognition(suspended: boolean) {
  // 再開した認識エンジンの結果には、それまでの表示分を一度だけ付ける。
  const displayed = useRef('')
  const [status, setStatus] = useState('準備中')
  const [confirmed, setConfirmed] = useState('')
  const [interim, setInterim] = useState('')

  useEffect(() => {
    if (!Recognition || suspended) return
    const Engine = Recognition
    let current: LocalRecognition | undefined
    let restart: number
    let previous = displayed.current
    let quickEnds = 0

    function start() {
      try {
        const engine = new Engine()
        current = engine
        engine.processLocally = true
        if (!engine.processLocally) throw new Error('Local recognition unavailable')
        engine.lang = options.langs[0]
        engine.continuous = true
        engine.interimResults = true
        const started = performance.now()
        let finalText = ''
        let failed = false

        engine.onstart = () => setStatus('認識中')
        engine.onresult = ({ results }) => {
          // 結果一覧には確定済みの文も含まれるため、毎回この回の全文を組み直す。
          finalText = ''
          let pending = ''
          for (let i = 0; i < results.length; i++) {
            const result = results[i]
            if (result.isFinal) finalText += result[0].transcript
            else pending += result[0].transcript
          }
          displayed.current = previous + finalText + pending
          setConfirmed(previous + finalText)
          setInterim(pending)
        }
        engine.onerror = ({ error }) => {
          if (error === 'no-speech') return
          failed = true
          setStatus(messages[error] ?? '認識できませんでした。停止して再度開始してください。')
        }
        engine.onend = () => {
          displayed.current = previous + finalText
          setInterim('')
          if (failed) return
          previous += finalText
          quickEnds = performance.now() - started < 1000 ? quickEnds + 1 : 0
          if (quickEnds >= 3) {
            setStatus('認識が続きません。停止して再度開始してください。')
            return
          }
          setStatus('再開中')
          restart = window.setTimeout(start, 400)
        }
        engine.start()
      } catch {
        setStatus('端末内認識を開始できませんでした。')
      }
    }

    // StrictMode の初回クリーンアップ時は認識を開始しない。
    restart = window.setTimeout(start, 0)

    return () => {
      window.clearTimeout(restart)
      if (current) {
        current.onstart = current.onresult = current.onerror = current.onend = null
        current.abort()
      }
    }
  }, [suspended])

  return { status, confirmed, interim }
}
