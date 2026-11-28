import { useEffect, useState } from 'react'
import type { DemoData } from './data/contract.ts'
import { loadDemoData } from './data/loader.ts'
import { DemoScreen } from './screen/DemoScreen.tsx'
import { FailedScreen, LoadingScreen } from './screen/StatusScreens.tsx'

type Boot =
  | { status: 'loading' }
  | { status: 'failed'; reason: string }
  | { status: 'ready'; data: DemoData }

function App() {
  const [boot, setBoot] = useState<Boot>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true
    loadDemoData().then(
      (data) => {
        if (current) setBoot({ status: 'ready', data })
      },
      (error: unknown) => {
        const reason = error instanceof Error ? error.message : String(error)
        if (current) setBoot({ status: 'failed', reason })
      },
    )
    return () => {
      current = false
    }
  }, [attempt])

  function retry() {
    setBoot({ status: 'loading' })
    setAttempt((count) => count + 1)
  }

  return (
    <main className="relative h-dvh min-h-[40rem] overflow-hidden">
      {boot.status === 'loading' && <LoadingScreen />}
      {boot.status === 'failed' && <FailedScreen reason={boot.reason} onRetry={retry} />}
      {boot.status === 'ready' && <DemoScreen data={boot.data} />}
    </main>
  )
}

export default App
