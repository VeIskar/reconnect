/**
 * The mark that every block of numbers carries while the scenario is the hand-written
 * fixture, so a photo of one panel or of the map alone still says what it shows.
 */
export function SampleTag({ show }: { show: boolean }) {
  if (!show) return null
  return <span className="sample-tag">sample</span>
}
