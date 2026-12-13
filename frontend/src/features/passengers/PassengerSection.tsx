import { useState } from "react";
import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Loader } from "../../components/ui/loader";
import { createChartOptions } from "../../lib/chart-options";
import { colors } from "../../lib/chart-data";
import { PassengerChart } from "./PassengerChart";
import { usePassengerData } from "./usePassengerData";
import type { Boarding } from "./types";

const MODES = ["Bus", "Metro", "Train", "Tram", "Ferry"] as const;
const millions = (value: number) => `${(value / 1e6).toFixed(2)}M`;
const growth = (current: number, previous: number) => previous ? (current / previous - 1) * 100 : null;
const percent = (value: number | null) => value === null ? "N/A" : `${value.toFixed(1)}%`;

function exportCsv(rows: Boarding[]) {
  const csv = ["period,year,mode,boardings,source", ...rows.map(row => [row.period, row.year, row.mode, row.boardings, row.source].join(","))].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "passenger-boardings.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function PassengerSection({ dark }: { dark: boolean }) {
  const query = usePassengerData();
  const [period, setPeriod] = useState<Boarding["period"]>("annual");
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [mode, setMode] = useState("All");
  const rows = query.data ?? [];
  const scoped = rows.filter(row => row.period === period);
  const years = [...new Set(scoped.map(row => row.year))].sort((a, b) => a - b);
  const year = selectedYear ?? years.at(-1) ?? 2025;
  const previous = years.filter(value => value < year).at(-1);
  const modes = MODES.filter(value => mode === "All" || value === mode);
  const value = (y: number, m: string) => scoped.find(row => row.year === y && row.mode === m)?.boardings ?? 0;
  const total = (y: number) => value(y, mode === "All" ? "Total" : mode);
  const current = total(year);
  const change = previous === undefined ? null : growth(current, total(previous));
  const top = [...modes].sort((a, b) => value(year, b) - value(year, a))[0];
  const { base, axis } = createChartOptions(dark);
  const barAxes = (labels: string[]) => ({ ...base, xAxis: { ...axis, type: "category" as const, data: labels }, yAxis: { ...axis, type: "value" as const, axisLabel: { ...axis.axisLabel, formatter: "{value}M" } } });
  const comparison = previous === undefined ? [year] : [previous, year];
  const label = period === "annual" ? "Full year" : "January–September";
  const days = (Date.UTC(year, period === "annual" ? 12 : 9, 1) - Date.UTC(year, 0, 1)) / 86400000;

  return (
    <>
      <h2 id="passengers">Passenger demand analytics</h2>
      <Card className="space-y-4 p-4">
        <p className="text-sm text-muted-foreground">Actual HSL passenger boardings. Independent of scheduled-service filters. Transfers count as additional boardings.</p>
        <div className="flex flex-wrap items-end gap-3">
          <label className="grid min-w-0 gap-1 text-xs max-sm:flex-1">Period
            <select className="rounded-md border bg-card p-2" value={period} onChange={event => { setPeriod(event.target.value as Boarding["period"]); setSelectedYear(null); }}>
              <option value="annual">Full year</option><option value="jan-sep">January–September</option>
            </select>
          </label>
          <label className="grid min-w-0 gap-1 text-xs max-sm:flex-1">Year
            <select className="rounded-md border bg-card p-2" value={year} onChange={event => setSelectedYear(Number(event.target.value))}>
              {years.map(y => <option key={y}>{y}</option>)}
            </select>
          </label>
          <label className="grid min-w-0 gap-1 text-xs max-sm:flex-1">Mode
            <select className="rounded-md border bg-card p-2" value={mode} onChange={event => setMode(event.target.value)}>
              {["All", ...MODES].map(m => <option key={m}>{m}</option>)}
            </select>
          </label>
          <Button variant="outline" disabled={!scoped.length} onClick={() => exportCsv(scoped.filter(row => mode === "All" || row.mode === mode))}>Export period CSV</Button>
          <Button variant="outline" onClick={() => query.refetch()}>Refresh</Button>
        </div>
        <a className="text-xs text-blue-500 underline" href="https://www.hsl.fi/hsl/tutkimukset/matkustajamaarien-seuranta" target="_blank" rel="noreferrer">Official HSL passenger statistics</a>
      </Card>
      {query.isPending ? <Loader title="Loading passenger statistics" /> : query.isError ? <Card className="p-4">Unable to load passenger statistics. <Button onClick={() => query.refetch()}>Retry</Button></Card> : !scoped.length ? <Card className="p-4">No passenger records.</Card> : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[[`${year} boardings`, millions(current)], ["Daily average", Math.round(current / days).toLocaleString()], ["Leading selected mode", top], [previous ? `Change vs ${previous}` : "Previous comparison", percent(change)]].map(([title, metric]) => <Card key={title} className="min-w-0 p-4 max-sm:p-3"><p className="text-xs text-muted-foreground">{title}</p><strong className="text-xl">{metric}</strong></Card>)}
          </div>
          <div className="charts">
            <PassengerChart dark={dark} title="Passenger volume by year" description={`${label}; selected published years only.`} insight={`${year}: ${millions(current)} boardings. Missing years are not estimated.`} option={{ ...barAxes(years.map(String)), series: [{ type: "bar", name: "Boardings (millions)", data: years.map(y => total(y) / 1e6) }] }} />
            <PassengerChart dark={dark} title="Passenger mode share" description={`${label} ${year}; selected modes.`} insight={`${top} leads the selected modes with ${millions(value(year, top))} boardings.`} option={{ ...base, tooltip: { trigger: "item", formatter: "{b}: {c}M ({d}%)" }, series: [{ type: "pie", radius: ["40%", "65%"], data: modes.map(m => ({ name: m, value: value(year, m) / 1e6, itemStyle: { color: colors[m] } })) }] }} />
            <PassengerChart dark={dark} title="Passenger comparison" description={`${label}; comparable periods only.`} insight={previous ? `Selected boardings changed by ${percent(change)} versus ${previous}.` : "No earlier comparable period available."} option={{ ...barAxes([...modes]), series: comparison.map(y => ({ name: String(y), type: "bar", data: modes.map(m => value(y, m) / 1e6) })) }} />
            {previous !== undefined && <PassengerChart dark={dark} title="Passenger growth by mode" description={`${year} versus ${previous}; ${label}.`} insight={`Overall selected change: ${percent(change)}. Comparisons may span multiple years.`} option={{ ...barAxes([...modes]), yAxis: { ...axis, type: "value", axisLabel: { ...axis.axisLabel, formatter: "{value}%" } }, series: [{ type: "bar", name: "Change (%)", data: modes.map(m => growth(value(year, m), value(previous, m))) }] }} />}
          </div>
          <p className="text-xs text-muted-foreground">Tram includes light rail. Published figures are rounded to thousands; reported totals may differ slightly from mode sums. No passenger occupancy or route-level demand is inferred.</p>
        </>
      )}
    </>
  );
}
