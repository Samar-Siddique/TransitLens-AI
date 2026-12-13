import { useState } from "react";
import ReactECharts from "echarts-for-react";
import { Button } from "../ui/button";
import { colors, fmt, modes } from "../../lib/chart-data";
export function TreeView({ rows, dark }) {
  const [selected, setSelected] = useState("");
  const active = rows.some((r) => r.transport_mode === selected)
    ? selected
    : "";
  const total = rows.reduce((a, r) => a + r.scheduled_journeys, 0);
  const data = active
    ? rows
        .filter((r) => r.transport_mode === active)
        .map((r) => ({
          name: r.route_short_name + " (" + r.route_id + ")",
          value: r.scheduled_journeys,
          itemStyle: { color: colors[active] },
        }))
    : modes
        .map((m) => ({
          name: m,
          value: rows
            .filter((r) => r.transport_mode === m)
            .reduce((a, r) => a + r.scheduled_journeys, 0),
          itemStyle: { color: colors[m] },
        }))
        .filter((r) => r.value);
  return (
    <>
      <div className="flex flex-wrap gap-1">
        <Button variant="outline" onClick={() => setSelected("")}>
          All modes
        </Button>
        {modes
          .filter((m) => rows.some((r) => r.transport_mode === m))
          .map((m) => (
            <Button
              key={m}
              variant={active === m ? "default" : "outline"}
              onClick={() => setSelected(m)}
            >
              {m}
            </Button>
          ))}
      </div>
      <ReactECharts
        notMerge
        style={{ height: 300 }}
        onEvents={{
          click: (p) => {
            if (!active) setSelected(p.name);
          },
        }}
        option={{
          tooltip: {
            formatter: (p) =>
              `${p.name}: ${fmt(p.value)} journeys (${fmt((p.value / total) * 100)}% of selection)`,
          },
          series: [
            {
              type: "treemap",
              roam: false,
              nodeClick: false,
              breadcrumb: { show: false },
              left: 0,
              right: 0,
              top: 10,
              bottom: 10,
              visibleMin: 8,
              label: { show: true, formatter: "{b}", overflow: "truncate" },
              data,
            },
          ],
        }}
      />
      <p className="text-xs opacity-70">
        {active
          ? `${active}: ${data.length} routes. Select All modes to return.`
          : "Select a mode to drill down. Area represents journey count."}
      </p>
    </>
  );
}
