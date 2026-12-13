import { useRef, useState } from "react";
import ReactECharts from "echarts-for-react";
import { Download, Maximize2, Minimize2, Info, Lightbulb } from "lucide-react";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { Loader } from "../ui/loader";
import { fmt } from "../../lib/chart-data";
const guides = {
  "Geographical service coverage":
    "Zoom in to reveal individual stops. Larger circles mean more scheduled visits, not passengers.",
  "Transport mode share":
    "Compare slice sizes to see each mode’s share of scheduled journeys.",
  "Top 15 routes":
    "Longer bars indicate more scheduled departures in the selected period.",
  "Daily scheduled activity":
    "Follow each line across service dates to identify changes in scheduled activity.",
  "Weekday × hour heatmap":
    "Read a row for a weekday and a column for an hour. Brighter cells indicate more average departures.",
  "Weekday vs weekend":
    "Compare both lines at the same clock hour; higher values indicate more departures.",
  "Hourly transport composition":
    "The height of the stack is total activity; each colored band represents one mode.",
  "Journey duration histogram":
    "Each bar counts journeys within a five-minute duration range.",
  "Network hierarchy":
    "Rectangle area represents scheduled journeys. Select a mode to reveal its routes.",
  "Scheduled service intervals":
    "The median is the central line; the box spans the middle 50% of intervals. Full range includes long gaps.",
  "Distance vs duration":
    "Each point is a sampled journey. Read distance horizontally and duration vertically.",
  "Distance-duration correlation":
    "Values near +1 indicate a strong positive linear relationship; N/A means undefined.",
};
function insight(title, rows) {
  if (!rows.length) return "";
  const top = (key) =>
    rows.reduce((a, b) =>
      Number(b[key] ?? -Infinity) > Number(a[key] ?? -Infinity) ? b : a,
    );
  if (title.includes("coverage")) {
    const r = top("scheduled_stop_visits");
    return `${r.stop_name} (${r.transport_mode}) has ${fmt(r.scheduled_stop_visits)} scheduled visits, the highest displayed stop-mode total.`;
  }
  if (title.includes("intervals")) {
    const r = [...rows].sort((a, b) => a.median_headway - b.median_headway)[0];
    return `${r.transport_mode} has the shortest median interval: ${fmt(r.median_headway)} minutes.`;
  }
  if (title.includes("correlation")) {
    const valid = rows.filter((r) => r.distance_duration_correlation != null);
    if (!valid.length)
      return "Correlation is undefined for the current selection.";
    const r = valid.reduce((a, b) =>
      Math.abs(b.distance_duration_correlation) >
      Math.abs(a.distance_duration_correlation)
        ? b
        : a,
    );
    return `${r.transport_mode} has the strongest absolute correlation (${fmt(r.distance_duration_correlation)}).`;
  }
  if (title.includes("histogram")) {
    const bins = {};
    rows.forEach(
      (r) =>
        (bins[r.duration_bin] =
          (bins[r.duration_bin] || 0) + r.scheduled_journeys),
    );
    const b = Object.keys(bins).sort((a, b) => bins[b] - bins[a])[0];
    return `The most common duration range is ${b}–${Number(b) + 5} minutes (${fmt(bins[b])} journeys).`;
  }
  if (
    title.includes("heatmap") ||
    title.includes("weekend") ||
    title.includes("composition")
  ) {
    const groups = {};
    rows
      .filter((r) => !title.includes("composition") || r.day_type === "Weekday")
      .forEach((r) => {
        const k = `${r.day_name || r.day_type} at ${String(r.clock_hour).padStart(2, "0")}:00`;
        groups[k] = (groups[k] || 0) + r.average_journeys;
      });
    const k = Object.keys(groups).sort((a, b) => groups[b] - groups[a])[0];
    return k
      ? `Peak displayed activity: ${k}, ${fmt(groups[k])} average departures.`
      : "No matching hourly records.";
  }
  if (title.includes("Distance vs"))
    return `${fmt(rows.length)} sampled journeys; use the legend and zoom to compare modes.`;
  if (title.includes("hierarchy")) {
    const totals = {};
    rows.forEach(
      (r) =>
        (totals[r.transport_mode] =
          (totals[r.transport_mode] || 0) + r.scheduled_journeys),
    );
    const m = Object.keys(totals).sort((a, b) => totals[b] - totals[a])[0];
    return `${m} leads with ${fmt(totals[m])} scheduled journeys.`;
  }
  const r = top("scheduled_journeys");
  return `Highest displayed record: ${r.route_short_name || r.service_date || r.transport_mode} — ${fmt(r.scheduled_journeys)} scheduled journeys.`;
}
export default function ChartPanel({
  title,
  desc,
  option,
  custom,
  wide,
  rows,
  error,
  pending,
  retry,
}) {
  const ref = useRef(null);
  const [expanded, setExpanded] = useState(false);
  const [help, setHelp] = useState(false);
  function csv() {
    if (!rows.length) return;
    const keys = Object.keys(rows[0]);
    const quote = (v) => '"' + String(v ?? "").replace(/"/g, '""') + '"';
    const blob = new Blob(
      [
        keys.join(",") +
          "\n" +
          rows.map((r) => keys.map((k) => quote(r[k])).join(",")).join("\n"),
      ],
      { type: "text/csv" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = title + ".csv";
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <Card
      className={`p-5 max-sm:p-3 min-w-0 ${wide ? "col-span-full" : ""} ${expanded ? "fixed inset-3 z-[2000] overflow-auto shadow-2xl" : ""}`}
    >
      <div className="flex items-start justify-between gap-2 max-sm:flex-col">
        <div>
          <h3 className="font-semibold">{title}</h3>
          <p className="mt-1 text-xs opacity-70">{desc}</p>
        </div>
        <div className="flex flex-wrap gap-1 max-sm:w-full">
          <Button
            variant="outline"
            aria-label="How to read"
            onClick={() => setHelp(!help)}
          >
            <Info size={15} />
          </Button>
          <Button
            variant="outline"
            aria-label="Download CSV"
            disabled={!rows.length}
            onClick={csv}
          >
            <Download size={15} />
          </Button>
          {option && !pending && !error && rows.length > 0 && (
            <Button
              variant="outline"
              onClick={() => {
                const a = document.createElement("a");
                a.href = ref.current.getEchartsInstance().getDataURL({
                  pixelRatio: 2,
                  backgroundColor: document.documentElement.classList.contains(
                    "dark",
                  )
                    ? "#121f30"
                    : "#fff",
                });
                a.download = title + ".png";
                a.click();
              }}
            >
              PNG
            </Button>
          )}
          <Button
            variant="outline"
            aria-label="Toggle expanded chart"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </Button>
        </div>
      </div>
      {help && (
        <p className="my-3 rounded-lg bg-muted p-3 text-sm">
          {guides[title] || desc}
        </p>
      )}
      {error ? (
        <div className="notice">
          {error}
          <Button onClick={retry}>Retry</Button>
        </div>
      ) : pending ?(
  <Loader
    title={`Loading ${title.toLowerCase()}`}
    description="Fetching and processing transport data..."
    className="mt-4"
  />
) :  !rows.length ? (
        <div className="empty">No records for selected filters.</div>
      ) : (
        <div className="mt-4">
          {custom || (
            <ReactECharts
              ref={ref}
              option={option}
              notMerge
              style={{
                height: expanded
                  ? Math.max(350, window.innerHeight - 230)
                  : 350,
              }}
            />
          )}
          <div className="mt-4 flex gap-2 rounded-lg border border-border p-3 text-xs leading-relaxed">
            <Lightbulb size={17} className="shrink-0 text-amber-500" />
            <div>
              <strong>Key insight</strong>
              <p>{insight(title, rows)}</p>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
