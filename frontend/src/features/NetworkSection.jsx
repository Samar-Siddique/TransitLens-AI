import { colors, modes, days, hours, fmt, sum, group } from "../lib/chart-data";
import { createChartOptions } from "../lib/chart-options";
import MapView from "../components/charts/MapView";
export default function NetworkSection({ rows, panel, dark }) {
  const { ink, grid, axis, base, line, modeSeries } = createChartOptions(dark);
  const rt = rows("routes").slice(0, 15).reverse();
  const md = rows("transport-modes");
  return (
    <>
      <h2 id="coverage">Network coverage</h2>
      <div className="charts">
        {panel(
          "stops",
          "Geographical service coverage",
          "Bubble size represents scheduled stop visits.",
          null,
          <MapView rows={rows("stops")} dark={dark} />,
          true,
        )}
        {panel(
          "transport-modes",
          "Transport mode share",
          "Share of scheduled journeys.",
          {
            ...base,
            tooltip: { trigger: "item" },
            series: [
              {
                type: "pie",
                radius: ["46%", "73%"],
                center: ["50%", "45%"],
                label: { color: ink, formatter: "{b}: {d}%" },
                data: md.map((r) => ({
                  name: r.transport_mode,
                  value: r.scheduled_journeys,
                  itemStyle: { color: colors[r.transport_mode] },
                })),
              },
            ],
          },
        )}
        {panel("routes", "Top 15 routes", "Ranked by scheduled journeys.", {
          ...base,
          legend: { show: false },
          grid: {
            left: 35,
            right: 30,
            top: 10,
            bottom: 25,
            containLabel: true,
          },
          xAxis: { ...axis, type: "value" },
          yAxis: {
            ...axis,
            type: "category",
            data: rt.map((r) => `${r.route_short_name} · ${r.route_id}`),
          },
          series: [
            {
              type: "bar",
              data: rt.map((r) => ({
                value: r.scheduled_journeys,
                itemStyle: { color: colors[r.transport_mode] },
              })),
            },
          ],
        })}
      </div>
    </>
  );
}
