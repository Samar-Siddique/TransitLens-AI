export const MODE_COLORS: Record<string, string> = {
  Bus: "#4388ee",
  Tram: "#10b981",
  Train: "#a78bfa",
  Metro: "#f59e42",
  Ferry: "#22b8cf",
};

export interface Vehicle {
  id: string;
  mode: string;
  route: string;
  lat: number;
  lon: number;
  speed: number | null;
  heading: number | null;
  deviation: number | null;
  timestamp: number;
}

export function parseVehicle(topic: string, payload: string): Vehicle | null {
  const { VP: position } = JSON.parse(payload);
  if (!position) return null;
  const { lat, long, oper, veh, tsi } = position;
  const timestamp = Number(tsi) * 1000;
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(long) ||
    Math.abs(lat) > 90 ||
    Math.abs(long) > 180 ||
    oper == null ||
    veh == null ||
    !Number.isFinite(timestamp) ||
    Math.abs(Date.now() - timestamp) > 90000
  )
    return null;
  const modeName = topic.split("/")[6] || "";
  const mode = modeName.charAt(0).toUpperCase() + modeName.slice(1);
  const optionalNumber = (value: unknown) =>
    typeof value === "number" && Number.isFinite(value) ? value : null;
  const speed = optionalNumber(position.spd);
  return {
    id: `${oper}:${veh}`,
    mode: MODE_COLORS[mode] ? mode : "Other",
    route: String(position.desi || position.route || "Unknown"),
    lat,
    lon: long,
    timestamp,
    speed: speed === null ? null : speed * 3.6,
    heading: optionalNumber(position.hdg),
    deviation: optionalNumber(position.dl),
  };
}
