import { colors, modes, sum } from "./chart-data";

export function createChartOptions(dark) {
  const ink = dark ? "#b8c8db" : "#42536a",
    grid = dark ? "#26374b" : "#e2e8f0";
  const axis = {
    axisLabel: { color: ink },
    axisLine: { lineStyle: { color: grid } },
    splitLine: { lineStyle: { color: grid } },
  };
  const base = {
    backgroundColor: "transparent",
    color: Object.values(colors),
    textStyle: { color: ink, fontFamily: "Inter, system-ui" },
    tooltip: { trigger: "axis", confine: true },
    legend: { bottom: 0, textStyle: { color: ink }, type: "scroll" },
    grid: { left: 55, right: 22, top: 25, bottom: 62, containLabel: true },
  };
  const line = (x, series) => ({
    ...base,
    xAxis: { ...axis, type: "category", data: x },
    yAxis: { ...axis, type: "value" },
    series,
  });
  const modeSeries = (a, key, values, type = "line", stack = false) =>
    modes
      .filter((m) => a.some((r) => r.transport_mode === m))
      .map((m) => ({
        name: m,
        type,
        stack: stack ? "total" : undefined,
        areaStyle: stack && type === "line" ? { opacity: 0.65 } : undefined,
        symbol: "none",
        itemStyle: { color: colors[m] },
        data: values.map((v) =>
          sum(
            a.filter((r) => r.transport_mode === m && r[key] === v),
            key === "clock_hour" ? "average_journeys" : "scheduled_journeys",
          ),
        ),
      }));
  return { ink, grid, axis, base, line, modeSeries };
}
