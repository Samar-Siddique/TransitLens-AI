export const colors = {
  Bus: "#4388ee",
  Tram: "#10b981",
  Train: "#a78bfa",
  Metro: "#f59e42",
  Ferry: "#22b8cf",
};
export const modes = Object.keys(colors),
  days = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ],
  hours = Array.from({ length: 24 }, (_, i) => i),
  fmt = (n) =>
    n == null
      ? "—"
      : Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
export const sum = (a, k) => a.reduce((s, r) => s + Number(r[k] || 0), 0);
export const group = (a, k, v) => a.filter((r) => r[k] === v);
