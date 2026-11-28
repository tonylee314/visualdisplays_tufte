import { useEffect, useMemo, useState } from "react"
import { FilterBar } from "@/components/Filters"
import { Heatmap, type Sel } from "@/components/Heatmap"
import { IncidentPanel } from "@/components/IncidentPanel"
import { Legend } from "@/components/Legend"
import { TooltipProvider } from "@/components/ui/tooltip"
import { CLASS_ORDER, CLASS_SHORT, NBINS, OTHER, binLabel, incidents } from "@/lib/data"
import { inRange, inScope, readFilters, writeFilters, type Filters } from "@/lib/filters"

const PHRASE: Record<string, string> = { "Safety/guardrail failure": "safety", "Security exploit": "security", "Data exposure": "data-exposure" }
const join = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`)
const top = (xs: string[]) => {
  const m = new Map<string, number>()
  xs.forEach((x) => m.set(x, (m.get(x) ?? 0) + 1))
  return [...m.entries()].sort((a, b) => b[1] - a[1])[0]
}

/** The hero is derived from the current filters: class selection, vendor selection and period all change it. */
function heroFor(filters: Filters, shown: typeof incidents) {
  const n = shown.length
  if (n === 0) return { title: "No incidents match these filters", when: "", bullets: ["Widen the period or turn a class or vendor back on."], stats: [] as [number, string][] }

  const visible = CLASS_ORDER.filter((c) => !filters.hiddenClasses.includes(c))
  const kind = visible.length === CLASS_ORDER.length ? "agentic AI" : join(visible.map((c) => PHRASE[c]!))
  const [lo, hi] = filters.range
  const when = lo === 0 && hi === NBINS - 1 ? `${2021}–${2021 + Math.floor((NBINS - 1) / 2)}` : lo === hi ? binLabel(lo) : `${binLabel(lo)} – ${binLabel(hi)}`
  const title = `${n} ${kind} ${n === 1 ? "incident" : "incidents"}`

  const [cat, catN] = top(shown.map((d) => d.cat))!
  const named = shown.filter((d) => d.vendor !== OTHER)
  const vend = named.length ? top(named.map((d) => d.vendor)) : undefined
  const bullets = [`Most common: ${cat} (${catN})`]
  if (vend) bullets.push(`Most affected vendor: ${vend[0]} (${vend[1]})`)

  const stats = visible.map((c) => [shown.filter((d) => d.cls === c).length, CLASS_SHORT[c]!.toLowerCase()] as [number, string])
  return { title, when, bullets, stats }
}

export default function App() {
  const [filters, setFilters] = useState<Filters>(() => readFilters(location.search))
  const [sel, setSel] = useState<Sel>({})
  useEffect(() => writeFilters(filters), [filters])

  const shown = useMemo(() => incidents.filter((d) => inScope(d, filters) && inRange(d, filters)), [filters])
  const panelItems = useMemo(
    () => shown.filter((d) => (!sel.cat || d.cat === sel.cat) && (!sel.vendor || d.vendor === sel.vendor)),
    [shown, sel],
  )
  const hero = useMemo(() => heroFor(filters, shown), [filters, shown])

  return (
    <TooltipProvider>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:py-10">
        {/* hero and reading guide side by side on wide screens, stacked on narrow ones */}
        <div className="mb-6 grid gap-x-10 gap-y-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start">
          <header>
            <h1 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">{hero.title}</h1>
            {hero.when && <p className="mt-1 text-lg text-muted-foreground tabular-nums">{hero.when}</p>}
            <ul className="mt-3 list-disc space-y-0.5 pl-5 text-muted-foreground marker:text-[var(--heat-hi)]">
              {hero.bullets.map((b) => <li key={b}>{b}</li>)}
            </ul>
            <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
              {hero.stats.map(([v, l]) => (
                <div key={l}><dt className="sr-only">{l}</dt><dd><span className="text-lg font-semibold tabular-nums">{v}</span> <span className="text-muted-foreground">{l}</span></dd></div>
              ))}
            </dl>
          </header>

          <details open className="rounded-lg border bg-muted/40 px-4 py-3 text-sm">
            <summary className="cursor-pointer font-medium select-none">How to read this chart</summary>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted-foreground">
              <li>Each cell counts incidents of one <b className="font-medium text-foreground">type</b> (row) that involved one <b className="font-medium text-foreground">vendor</b> (column). Darker = a bigger share of what's shown; a dot = none.</li>
              <li><b className="font-medium text-foreground">Hover</b> a cell for its count and dates. <b className="font-medium text-foreground">Click</b> a cell, row name or vendor name to list those incidents.</li>
              <li>Narrow things down with <b className="font-medium text-foreground">Class</b>, <b className="font-medium text-foreground">Vendor</b> and <b className="font-medium text-foreground">Period</b>. Shades rescale to whatever is on screen.</li>
            </ol>
          </details>
        </div>

        <FilterBar filters={filters} onChange={(f) => { setFilters(f); setSel({}) }} />

        {/* legend beside the heatmap on wide screens (fills the space the half-year column used), above it on narrow ones */}
        <section className="mt-8 flex flex-col gap-5 xl:flex-row-reverse xl:items-start xl:gap-10" aria-label="Incidents by category and vendor">
          <aside className="xl:sticky xl:top-6 xl:w-64 xl:shrink-0 xl:pt-14"><Legend shownTotal={shown.length} /></aside>
          <div className="min-w-0 flex-1">
            <p className="mb-2 text-xs text-muted-foreground md:hidden">Scroll sideways to see every column →</p>
            <Heatmap filters={filters} sel={sel} onSelect={setSel} />
          </div>
        </section>
      </main>
      <IncidentPanel sel={sel} items={panelItems} onClose={() => setSel({})} />
    </TooltipProvider>
  )
}
