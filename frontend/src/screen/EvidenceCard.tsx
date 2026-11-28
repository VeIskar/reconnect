import { useEffect, useRef, type ReactNode } from 'react'
import { acquiredAt, acquiredDay, whole } from '../view/format.ts'
import { helpsAlone } from '../view/plans.ts'
import type { SectionView } from '../view/sections.ts'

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
    <div className="fact">
      <dt className="fact__label">{label}</dt>
      <dd className="fact__value">{children}</dd>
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
  // A section that does nothing alone carries no rank number anywhere else on screen.
  const ranked = helpsAlone(section.if_rebuilt)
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
      <div className="evidence">
        <div className="evidence__head">
          {ranked && (
            <span className="evidence__rank" aria-hidden="true">
              {section.rank}
            </span>
          )}
          <div className="min-w-0 grow">
            <h2 id="evidence-heading" className="evidence__title">
              {ranked ? `Evidence for section ${section.rank}` : 'Evidence for this section'}
            </h2>
            <p className="evidence__name">{section.name}</p>
          </div>
          <button type="button" onClick={() => dialogRef.current?.close()} className="quiet-button">
            Close
          </button>
        </div>

        {/* The source at a glance; the full record stays under the fold below. */}
        <p className="evidence__source">
          Copernicus EMS {source.activation} · {source.sensor} · {acquiredDay(source.acquired, true)}
        </p>

        {sample ? (
          <p className="evidence__lead">
            This section is written by hand to test the screen. It is modelled on a real
            Copernicus product: the EU's satellite emergency mapping of {source.area}, from a{' '}
            {source.sensor} image of {acquiredDay(source.acquired)}.
          </p>
        ) : (
          <p className="evidence__lead">
            The EU's satellite emergency mapping service graded this road{' '}
            <strong>{section.grade.toLowerCase()}</strong>, from a {source.sensor} image of{' '}
            {acquiredDay(source.acquired)}.
          </p>
        )}

        {sample && (
          <p className="sample-note">
            <strong className="sample-note__lead">Sample data.</strong> The Copernicus
            product is real. This road section is written by hand.
          </p>
        )}

        <details className="evidence__details">
          <summary className="evidence__more">Technical details and sources</summary>
        <section aria-labelledby="evidence-product" className="evidence__block">
          <h3 id="evidence-product" className="eyebrow">
            Copernicus product
          </h3>
          <dl className="facts">
            <Fact label="Provider">{source.provider}</Fact>
            <Fact label="Activation">{source.activation}</Fact>
            <Fact label="Area">{source.area}</Fact>
            <Fact label="Product">{source.product}</Fact>
            <Fact label="Sensor">{source.sensor}</Fact>
            <Fact label="Acquired">
              {acquiredAt(source.acquired)}
              <span className="fact__aside">as listed by EMS</span>
            </Fact>
          </dl>
          <p className="evidence__attribution">{source.attribution}</p>
        </section>

        <section aria-labelledby="evidence-section" className="evidence__block">
          <h3 id="evidence-section" className="eyebrow">
            This section
          </h3>
          <dl className="facts">
            <Fact label="Damage grade">{section.grade}</Fact>
            <Fact label="Length">{whole(section.length_m)} m</Fact>
          </dl>
        </section>

        <section aria-labelledby="evidence-other" className="evidence__block evidence__prose">
          <h3 id="evidence-other" className="eyebrow">
            {sample ? 'Real data will come from' : 'Other sources'}
          </h3>
          <p>
            <span className="font-semibold text-ink">Roads.</span> {ROADS}
          </p>
          <p>
            <span className="font-semibold text-ink">Population.</span> {POPULATION}
          </p>
        </section>

        </details>

        <section aria-labelledby="evidence-model" className="evidence__block evidence__prose">
          <h3 id="evidence-model" className="eyebrow">
            How the model reads the map
          </h3>
          <p>Destroyed roads are closed. Damaged and Possibly damaged roads are routed as open.</p>
          <p>
            No observation: outside the assessed areas or not analysed. Routed as open; nobody has
            checked that they can be driven.
          </p>
          <p>Estimated residents: GHSL 2020 population model, 100 m grid.</p>
          <p>
            Road access is modelled; the hospital's own operation on these days is not part of the
            model.
          </p>
        </section>

        <p className="evidence__note">
          <span className="font-semibold text-ink">Roads without an assessment</span> are counted as
          open and marked "no observation" on the map.
        </p>
      </div>
    </dialog>
  )
}
