import { Component, type ReactNode } from 'react'

type MapBoundaryProps = {
  /** Called when the map gave up, so the screen stops waiting for its first frame. */
  onFailed: () => void
  children: ReactNode
}

/**
 * Keeps a map that cannot start from taking the screen with it. MapLibre throws when the
 * browser gives no WebGL context (an old projector laptop, a locked-down browser), and the
 * map module itself can fail to load; neither touches the numbers, the list or the evidence.
 */
export class MapBoundary extends Component<MapBoundaryProps, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    this.props.onFailed()
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="valley-map">
        <p className="valley-map__failure" role="alert">
          The map cannot be drawn in this browser: it needs WebGL. Everything else on this
          screen works without it.
        </p>
      </div>
    )
  }
}
