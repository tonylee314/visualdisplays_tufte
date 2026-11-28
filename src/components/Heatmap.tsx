import { useMemo, useState, type KeyboardEvent } from "react"
import { cn } from "@/lib/utils"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { CATS, CLASS_LABEL, CLASS_ORDER, VENDOR_LIST, VENDOR_SHORT, classOf, heatPct, incidents, type Incident } from "@/lib/data"
import { inRange, inScope, type Filters } from "@/lib/filters"

export type Sel = { cat?: string; vendor?: string }

const key = (cat: string, vendor: string) => `${cat}|${vendor}`

function CellTip({ cat, vendor, items, rowTotal }: { cat: string; vendor: string; items: Incident[]; rowTotal: number }) {
  const sorted = [...items].sort((a, b) => a.t - b.t)
  return (
    <div className="space-y-1">
      <div className="font-medium">{cat} <span className="text-muted-foreground">×</span> {vendor}</div>
      <div className="flex items-baseline gap-1.5">
        <span className="text-2xl leading-none font-semibold tabular-nums">{items.length}</span>
        <span className="text-muted-foreground">of {rowTotal} in this category</span>
      </div>
      <div className="text-muted-foreground">{sorted[0]!.label}{sorted.length > 1 && ` – ${sorted[sorted.length - 1]!.label}`}</div>
      <div className="text-[11px] text-muted-foreground">Click to list incidents</div>
    </div>
  )
}

export function Heatmap({ filters, sel, onSelect }: { filters: Filters; sel: Sel; onSelect: (s: Sel) => void }) {
  const [rove, setRove] = useState<[number, number] | null>(null)

  const vendors = VENDOR_LIST.filter((v) => !filters.hiddenVendors.includes(v))
  const groups = CLASS_ORDER.filter((k) => !filters.hiddenClasses.includes(k)).map((k) => ({ k, cats: CATS.filter((c) => classOf(c) === k) }))
  const flatCats = groups.flatMap((g) => g.cats)

  const { shown, cell, rowTot, colTot } = useMemo(() => {
    const shown = incidents.filter((d) => inScope(d, filters) && inRange(d, filters))
    const cell = new Map<string, Incident[]>(), rowTot = new Map<string, number>(), colTot = new Map<string, number>()
    shown.forEach((d) => {
      const k = key(d.cat, d.vendor)
      cell.set(k, [...(cell.get(k) ?? []), d])
      rowTot.set(d.cat, (rowTot.get(d.cat) ?? 0) + 1)
      colTot.set(d.vendor, (colTot.get(d.vendor) ?? 0) + 1)
    })
    return { shown, cell, rowTot, colTot }
  }, [filters])

  if (shown.length === 0)
    return (
      <div className="flex min-h-48 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
        No incidents match these filters.
      </div>
    )

  const cols = `minmax(9.5rem,15rem) repeat(${vendors.length}, 4rem) 4.5rem`

  // keyboard: arrow keys move between non-empty cells (roving tabindex)
  const empty = (r: number, c: number) => !cell.has(key(flatCats[r]!, vendors[c]!))
  const firstFilled: [number, number] = (() => {
    for (let r = 0; r < flatCats.length; r++) for (let c = 0; c < vendors.length; c++) if (!empty(r, c)) return [r, c]
    return [0, 0]
  })()
  const active = rove && !empty(rove[0], rove[1]) && rove[0] < flatCats.length && rove[1] < vendors.length ? rove : firstFilled
  const onKey = (e: KeyboardEvent, r: number, c: number) => {
    const d: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }
    const step = d[e.key]
    if (!step) return
    e.preventDefault()
    let nr = r + step[0], nc = c + step[1]
    while (nr >= 0 && nr < flatCats.length && nc >= 0 && nc < vendors.length) {
      if (!empty(nr, nc)) {
        document.querySelector<HTMLElement>(`[data-r="${nr}"][data-c="${nc}"]`)?.focus()
        return
      }
      nr += step[0]; nc += step[1]
    }
  }

  let rowIndex = -1
  return (
    <div className="relative -mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
      <div className="min-w-max">
        {/* column headers */}
        <div className="grid items-end" style={{ gridTemplateColumns: cols }}>
          <div />
          {vendors.map((v) => {
            const [a, b] = VENDOR_SHORT[v] ?? [v]
            const on = sel.vendor === v && !sel.cat
            return (
              <button
                key={v}
                onClick={() => onSelect(on ? {} : { vendor: v })}
                aria-pressed={on}
                aria-label={`${v}: list incidents`}
                className={cn("mx-px min-h-11 rounded-sm px-0.5 pb-1 text-center text-xs leading-tight text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50", on && "font-semibold text-foreground")}
              >
                {a}{b && <><br />{b}</>}
              </button>
            )
          })}
          <div className="pb-1 pr-1 text-right text-xs text-muted-foreground">Row total</div>
        </div>

        {groups.map(({ k, cats }) => {
          const n = shown.filter((d) => d.cls === k).length
          return (
            <section key={k} className="mt-6 first:mt-2" aria-label={CLASS_LABEL[k]}>
              <h3 className="mb-1 border-t border-foreground/25 pt-2 text-sm font-semibold tracking-wide text-foreground">
                {CLASS_LABEL[k]} <span className="font-normal text-muted-foreground tabular-nums">· {n}</span>
              </h3>
              {cats.map((cat) => {
                rowIndex++
                const r = rowIndex
                const dimRow = !!sel.cat && sel.cat !== cat
                const total = rowTot.get(cat) ?? 0
                return (
                  <div key={cat} className={cn("grid items-center transition-opacity duration-150", dimRow && "opacity-30")} style={{ gridTemplateColumns: cols }}>
                    <button
                      onClick={() => onSelect(sel.cat === cat && !sel.vendor ? {} : { cat })}
                      aria-pressed={sel.cat === cat && !sel.vendor}
                      className={cn("min-h-7 rounded-sm pr-3 text-right text-[13px] outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50", sel.cat === cat && !sel.vendor && "font-semibold")}
                    >
                      {cat}
                    </button>
                    {vendors.map((v, c) => {
                      const items = cell.get(key(cat, v))
                      // zero incidents in view: a faint dot, so "none" reads differently from "a few" (light pink)
                      if (!items)
                        return (
                          <div key={v} className="flex h-7 items-center justify-center" aria-hidden>
                            <span className="block size-[3px] rounded-full bg-muted-foreground opacity-35" />
                          </div>
                        )
                      const n = items.length, p = heatPct(n, shown.length)
                      const selected = sel.cat === cat && sel.vendor === v
                      const dimCell = (sel.cat || sel.vendor) && !((!sel.cat || sel.cat === cat) && (!sel.vendor || sel.vendor === v))
                      const isActive = active[0] === r && active[1] === c
                      return (
                        <Tooltip key={v}>
                          <TooltipTrigger asChild>
                            <button
                              data-r={r} data-c={c}
                              tabIndex={isActive ? 0 : -1}
                              aria-label={`${cat}, ${v}: ${n} incident${n === 1 ? "" : "s"}`}
                              aria-pressed={selected}
                              onClick={() => { setRove([r, c]); onSelect(selected ? {} : { cat, vendor: v }) }}
                              onKeyDown={(e) => onKey(e, r, c)}
                              onFocus={() => setRove([r, c])}
                              style={{ backgroundColor: `color-mix(in oklab, var(--heat-hi) ${p}%, var(--heat-lo))` }}
                              className={cn(
                                "m-px flex h-7 items-center justify-center rounded-[3px] text-xs font-medium tabular-nums outline-none transition-opacity duration-150 focus-visible:ring-[3px] focus-visible:ring-ring",
                                selected && "ring-2 ring-foreground",
                                dimCell && "opacity-30",
                              )}
                            >
                            </button>
                          </TooltipTrigger>
                          <TooltipContent side="top"><CellTip cat={cat} vendor={v} items={items} rowTotal={total} /></TooltipContent>
                        </Tooltip>
                      )
                    })}
                    <div className="pr-1 text-right text-xs text-muted-foreground tabular-nums" aria-label={`${total} total`}>{total}</div>
                  </div>
                )
              })}
            </section>
          )
        })}

        {/* column totals */}
        <div className="mt-2 grid items-start border-t pt-1.5" style={{ gridTemplateColumns: cols }}>
          <div className="pr-3 text-right text-[11px] text-muted-foreground">Column total</div>
          {vendors.map((v) => (
            <div key={v} className="text-center text-xs text-muted-foreground tabular-nums">{colTot.get(v) ?? 0}</div>
          ))}
          <div />
        </div>
      </div>
    </div>
  )
}
