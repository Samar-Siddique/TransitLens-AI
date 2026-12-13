import ChartPanel from "./ChartPanel";
export function createChartPanel({ rows, data, errors, retry }) {
  function panel(id, title, desc, option, custom, wide = false) {
    const keys = Array.isArray(id) ? id : [id];
    return (
      <ChartPanel
        key={title}
        title={title}
        desc={desc}
        option={option}
        custom={custom}
        wide={wide}
        rows={rows(keys[0])}
        error={errors[keys.find((k) => errors[k])]}
        pending={keys.some((k) => data[k] === undefined)}
        retry={() => keys.forEach(retry)}
      />
    );
  }
  return panel;
}
