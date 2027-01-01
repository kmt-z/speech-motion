import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { createReport, type Pace, type Report } from '../practiceReport.ts'

export type ReportSummary = Pick<Report, 'elapsed' | 'volume' | 'speed' | 'pauses'>

export function usePracticeReport(
  started: boolean, suspended: boolean, volume: number, average: number, elapsedMs: () => number,
) {
  const session = useRef<ReturnType<typeof createReport> | null>(null)
  const [report, setReport] = useState<Report | null>(null)
  const [previous, setPrevious] = useState<ReportSummary | null>(null)

  useLayoutEffect(() => {
    session.current = started ? createReport() : null
  }, [started])

  useLayoutEffect(() => {
    if (suspended) session.current?.pause(elapsedMs())
    else session.current?.volume(elapsedMs(), volume, average)
  }, [started, suspended, volume, average, elapsedMs])

  const onSpeed = useCallback((pace: Pace) => {
    session.current?.speed(elapsedMs(), pace)
  }, [elapsedMs])

  function finish(limit: number) {
    if (!session.current) return
    setReport(session.current.finish(elapsedMs(), limit))
    session.current = null
  }

  function reset() {
    if (!report) return
    const { elapsed, volume, speed, pauses } = report
    setPrevious({ elapsed, volume, speed, pauses })
    setReport(null)
  }

  return { report, previous, onSpeed, finish, reset }
}
