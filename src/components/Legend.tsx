import { REF_SHARE, heatPct } from "@/lib/data"

const pct = (x: number) => `${x < 0.1 ? (x * 100).toFixed(1) : Math.round(x * 100)}%`

/** Swatch counts for the current view: 1 incident, then the counts that reach ~25%, ~56% and 100% of the colour ramp. */
function steps(shownTotal: number) {
  const top = Math.max(1, Math.ceil(REF_SHARE * shownTotal)) // smallest count that gets the darkest shade
  const xs = [1, Math.round(0.25 * top), Math.round(0.5625 * top), top].filter((n) => n >= 1)
  return [...new Set(xs)].sort((a, b) => a - b)
}

/** Colour key for the heatmap: what each shade means in the current view, and what an empty cell looks like. */
export function Legend({ shownTotal }: { shownTotal: number }) {
  if (shownTotal === 0) return null
  const counts = steps(shownTotal)
  return (
    <figure className="space-y-2 text-xs text-muted-foreground" aria-label="Colour legend">
      <figcaption className="font-medium text-foreground">
        Cell shade = share of the <span className="tabular-nums">{shownTotal}</span> incidents shown
      </figcaption>
      <div className="flex items-start gap-1.5">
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
      <p className="max-w-60 text-[11px] leading-snug">
        Numbers are incidents in a cell; percentages are their share of everything shown. A dot means none.
      </p>
    </figure>
  )
}
