export function Wordmark() {
  return (
    <p className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-ink">
      <svg viewBox="0 0 28 16" className="h-4 w-7" aria-hidden="true">
        <path
          d="M4 8h6m8 0h6"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="4" cy="8" r="3" fill="currentColor" />
        <circle cx="24" cy="8" r="3" fill="currentColor" />
        <path d="M12 4l4 8" fill="none" stroke="var(--color-action)" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      ReConnect
    </p>
  )
}

// No heading here: the heading of the screen is the scenario's own title, and that arrives
// with the data.
export function LoadingScreen() {
  return (
    <div className="absolute inset-0 grid place-content-center justify-items-center gap-4 bg-page">
      <Wordmark />
      <p role="status" className="text-base text-ink-soft">
        Loading the scenario
      </p>
    </div>
  )
}

type FailedScreenProps = {
  reason: string
  onRetry: () => void
}

export function FailedScreen({ reason, onRetry }: FailedScreenProps) {
  return (
    <div className="absolute inset-0 grid place-content-center gap-5 bg-page p-8">
      <Wordmark />
      <h1 className="text-3xl font-semibold">The scenario did not load</h1>
      <p role="alert" className="max-w-xl text-lg leading-relaxed text-ink-soft">
        {reason}. Start the API as README.md "Run" describes, then try again.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="min-h-11 justify-self-start rounded-lg bg-action px-5 text-base font-semibold text-action-ink"
      >
        Try again
      </button>
    </div>
  )
}
