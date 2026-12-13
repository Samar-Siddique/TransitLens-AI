import { useState } from "react";
import ReactECharts from "echarts-for-react";
import { Button } from "../ui/button";
import { colors, fmt, modes } from "../../lib/chart-data";
export function HeadwayView({ rows, dark }) {
  const [full, setFull] = useState(false);
  const ink = dark ? "#cbd5e1" : "#334155";
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button
          variant={full ? "outline" : "default"}
          onClick={() => setFull(false)}
        >
          Typical intervals
        </Button>
        <Button
          variant={full ? "default" : "outline"}
          onClick={() => setFull(true)}
        >
          Full range
        </Button>
      </div>
      <ReactECharts
        style={{ height: 300 }}
        notMerge
        option={{
          textStyle: { color: ink },
          grid: { left: 75, right: 25, bottom: 45, top: 15 },
          tooltip: {
            trigger: "item",
            formatter: (p) => {
              const r = rows[p.dataIndex];
              return `${r.transport_mode}<br/>Median: ${r.median_headway} min<br/>Middle 50%: ${r.q1}–${r.q3} min<br/>Min/max: ${r.minimum_headway}–${r.maximum_headway} min`;
            },
          },
          xAxis: {
            type: "value",
            name: "Minutes",
            nameLocation: "middle",
            nameGap: 25,
            axisLabel: { color: ink },
          },
          yAxis: {
            type: "category",
            data: rows.map((r) => r.transport_mode),
            inverse: true,
            axisLabel: { color: ink },
          },
          series: [
            {
              type: "boxplot",
              data: rows.map((r) => ({
                value: [
                  full ? r.minimum_headway : r.q1,
                  r.q1,
                  r.median_headway,
                  r.q3,
                  full ? r.maximum_headway : r.q3,
                ],
                itemStyle: {
                  color: colors[r.transport_mode] + "55",
                  borderColor: colors[r.transport_mode],
                },
              })),
            },
          ],
        }}
      />
      <p className="text-xs opacity-70">
        {full
          ? "Whiskers show observed minimum and maximum."
          : "Focused view shows Q1–Q3 and median only; long gaps remain in full range."}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {rows.map((r) => (
          <span
            key={r.transport_mode}
            className="rounded-md bg-muted px-2 py-1 text-xs"
          >
            {r.transport_mode}: {fmt(r.median_headway)} min
          </span>
        ))}
      </div>
    </>
  );
}
