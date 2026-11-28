import { useId } from 'react'

/** The name on a black plate, lettered like the board it heads. */
export function Wordmark() {
  const disc = useId()
  return (
    <p className="wordmark">
      <svg viewBox="0 0 24 24" className="wordmark__mark" aria-hidden="true">
        {/* The end-of-restrictions sign: a white disc crossed by a black band. The closure is
            lifted, the road connects again. */}
        <defs>
          <clipPath id={disc}>
            <circle cx="12" cy="12" r="10.5" />
          </clipPath>
        </defs>
        <circle cx="12" cy="12" r="10.5" fill="#fff" />
        <g clipPath={`url(#${disc})`} stroke="#111" strokeWidth="1.6">
          <path d="M3 17.5 17.5 3M5.2 19.7 19.7 5.2M7.4 21.9 21.9 7.4" />
        </g>
      </svg>
      ReConnect
    </p>
  )
}

// No heading here: the heading of the screen is the scenario's own title, and that arrives
// with the data.
export function LoadingScreen({ belowMasthead = false }: { belowMasthead?: boolean }) {
  return (
    <div className="status-screen" data-below-masthead={belowMasthead}>
      <Wordmark />
      <p role="status" className="status-screen__line">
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
    <div className="status-screen status-screen--failed">
      <Wordmark />
      <h1 className="status-screen__title">The scenario did not load</h1>
      <p role="alert" className="status-screen__reason">
        {reason}. Start the API as README.md "Run" describes, then try again.
      </p>
      <button type="button" onClick={onRetry} className="primary-button">
        Try again
      </button>
    </div>
  )
}
