import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { createReport, type Pace, type Report } from '../practiceReport.ts'

export function usePracticeReport(
  active: boolean, volume: number, average: number, elapsedMs: () => number,
) {
  const session = useRef<ReturnType<typeof createReport> | null>(null)
  const [report, setReport] = useState<Report | null>(null)

  useLayoutEffect(() => {
    session.current = active ? createReport() : null
  }, [active])

  useLayoutEffect(() => {
    session.current?.volume(elapsedMs(), volume, average)
  }, [active, volume, average, elapsedMs])

  const onSpeed = useCallback((pace: Pace) => {
    session.current?.speed(elapsedMs(), pace)
  }, [elapsedMs])

  function finish(limit: number) {
    if (!session.current) return
    setReport(session.current.finish(elapsedMs(), limit))
    session.current = null
  }

  return { report, onSpeed, finish, reset: () => setReport(null) }
}
