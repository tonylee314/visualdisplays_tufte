import { REF_SHARE, heatPct } from "@/lib/data"

const pct = (x: number) => `${x < 0.1 ? (x * 100).toFixed(1) : Math.round(x * 100)}%`

/** Swatch counts for the current view: 1 incident, then the counts that reach ~25%, ~56% and 100% of the colour ramp. */
function steps(shownTotal: number) {
  const top = Math.max(1, Math.ceil(REF_SHARE * shownTotal)) // smallest count that gets the darkest shade
  const xs = [1, Math.round(0.25 * top), Math.round(0.5625 * top), top].filter((n) => n >= 1)
  return [...new Set(xs)].sort((a, b) => a - b)
}

/** Explains the two encodings that reviewers found unclear: cell shade (incl. empty cells) and the half-year bars. */
export function Legend({ shownTotal }: { shownTotal: number }) {
  if (shownTotal === 0) return null
  const counts = steps(shownTotal)
  return (
    <div className="mb-4 flex flex-wrap gap-x-10 gap-y-3 text-xs text-muted-foreground" aria-label="Legend">
      <figure className="space-y-1">
        <figcaption className="font-medium text-foreground">Cell shade = share of the {shownTotal} incidents shown</figcaption>
        <div className="flex items-end gap-1.5">
          <div className="flex flex-col items-center gap-0.5">
            <div className="flex h-5 w-8 items-center justify-center rounded-[3px] border border-dashed border-border" aria-hidden>
              <span className="block size-[3px] rounded-full bg-muted-foreground opacity-35" />
            </div>
            <span className="tabular-nums">0</span>
          </div>
          {counts.map((n, i) => {
            const last = i === counts.length - 1 && counts.length > 1
            return (
              <div key={n} className="flex flex-col items-center gap-0.5">
                <div
                  className="h-5 w-8 rounded-[3px]"
                  style={{ backgroundColor: `color-mix(in oklab, var(--heat-hi) ${heatPct(n, shownTotal)}%, var(--heat-lo))` }}
                  aria-hidden
                />
                <span className="tabular-nums">{last ? "≥" : ""}{n}</span>
                <span className="text-[10.5px] tabular-nums opacity-80">{pct(n / shownTotal)}</span>
              </div>
            )
          })}
        </div>
        <p className="max-w-xs text-[11px] leading-snug">
          Numbers are incident counts in that cell; percentages are their share. A dot means none in this view.
        </p>
      </figure>

      <figure className="space-y-1">
        <figcaption className="font-medium text-foreground">Bars on the right = incidents per half-year</figcaption>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="flex items-center gap-1.5">
            <svg width={16} height={14} aria-hidden><rect x={0} y={2} width={16} height={12} fill="var(--spark-all)" /></svg>
            all vendors in that row
          </span>
          <span className="flex items-center gap-1.5">
            <svg width={16} height={14} aria-hidden><rect x={0} y={6} width={16} height={8} fill="var(--spark-sel)" /></svg>
            the vendor or cell you hover / select
          </span>
        </div>
        <p className="max-w-sm text-[11px] leading-snug">
          One bar per half-year (H1 = Jan–Jun, H2 = Jul–Dec), 2021–2026. Same height scale in every row. Faded bars fall outside the chosen period.
        </p>
      </figure>
    </div>
  )
}
