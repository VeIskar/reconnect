import { useEffect, useRef, type ReactNode } from 'react'
import { acquiredAt, whole } from '../view/format.ts'
import type { SectionView } from '../view/sections.ts'
import { SampleTag } from './SampleTag.tsx'

// The sources behind every scenario of the pipeline, as docs/DATA.md records them. They are
// not fields of the scenario file: the Field contract names only the damage sources.
const ROADS = 'OpenStreetMap before the flood, © OpenStreetMap contributors'
const POPULATION =
  'GHSL GHS-POP R2023A, epoch 2020, European Commission JRC, CC BY 4.0. A model: residents are estimated.'

type EvidenceCardProps = {
  view: SectionView
  /** True for the hand-written fixture, whose sections were never observed. */
  sample: boolean
  onClose: () => void
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[7.25rem_1fr] items-baseline gap-x-3 border-b border-rule py-1">
      <dt className="text-sm leading-snug text-ink-soft">{label}</dt>
      <dd className="text-[0.9375rem] leading-snug font-medium text-ink">{children}</dd>
    </div>
  )
}

/**
 * M4 and demo click 4: where the result for the picked section comes from. A modal dialog,
 * so the browser moves the focus into it, keeps it there, closes it on Escape and hands the
 * focus back to "Show evidence". What Copernicus published and what the scenario says about
 * this one section are two lists: in a fixture only the first is real.
 */
export function EvidenceCard({ view, sample, onClose }: EvidenceCardProps) {
  const { section, source } = view
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog !== null && !dialog.open) dialog.showModal()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      data-testid="evidence-card"
      aria-labelledby="evidence-heading"
      className="evidence-card"
      onClose={onClose}
      onClick={(event) => {
        // A click that lands on the dialog itself is a click on its backdrop.
        if (event.target === event.currentTarget) event.currentTarget.close()
      }}
    >
      <div className="flex flex-col gap-2.5 px-5 py-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="evidence-heading" className="panel-heading">
              Evidence for section {section.rank}
            </h2>
            <p className="mt-1 text-[0.9375rem] leading-snug font-semibold text-ink">{section.name}</p>
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="quiet-button min-h-11 flex-none rounded-lg border border-rule px-4 text-base font-semibold text-ink"
          >
            Close
          </button>
        </div>

        {sample && (
          <p className="rounded-lg border border-sample px-3 py-2 text-sm leading-snug text-ink">
            <strong className="font-semibold text-sample">Sample data.</strong> The Copernicus
            product is real. This road section is written by hand.
          </p>
        )}

        <section aria-labelledby="evidence-product">
          <h3 id="evidence-product" className="panel-heading">
            Copernicus product
          </h3>
          <dl className="mt-1">
            <Fact label="Provider">{source.provider}</Fact>
            <Fact label="Activation">{source.activation}</Fact>
            <Fact label="Area">{source.area}</Fact>
            <Fact label="Product">{source.product}</Fact>
            <Fact label="Sensor">{source.sensor}</Fact>
            <Fact label="Acquired">
              {acquiredAt(source.acquired)}
              <span className="ml-2 text-sm font-normal text-ink-soft">as listed by EMS</span>
            </Fact>
          </dl>
          <p className="mt-2 text-sm leading-snug text-ink-soft">{source.attribution}</p>
        </section>

        <section aria-labelledby="evidence-section">
          <h3 id="evidence-section" className="panel-heading">
            This section <SampleTag show={sample} />
          </h3>
          <dl className="mt-1">
            <Fact label="Damage grade">{section.grade}</Fact>
            <Fact label="Length">{whole(section.length_m)} m</Fact>
          </dl>
        </section>

        <section aria-labelledby="evidence-other" className="grid gap-1.5 text-sm leading-snug text-ink-soft">
          <h3 id="evidence-other" className="panel-heading">
            {sample ? 'Real data will come from' : 'Other sources'}
          </h3>
          <p>
            <span className="font-semibold text-ink">Roads.</span> {ROADS}
          </p>
          <p>
            <span className="font-semibold text-ink">Population.</span> {POPULATION}
          </p>
        </section>

        <p className="border-t border-rule pt-3 text-sm leading-snug text-ink-soft">
          <span className="font-semibold text-ink">Roads without an assessment</span> are counted as
          open and marked "no observation" on the map.
        </p>
      </div>
    </dialog>
  )
}
