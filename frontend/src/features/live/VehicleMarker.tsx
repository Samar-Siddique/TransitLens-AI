import { memo, useMemo, useRef } from "react";
import { divIcon, type Marker as LeafletMarker, type LatLngTuple } from "leaflet";
import { Marker, Popup, Tooltip } from "react-leaflet";
import { MODE_COLORS, type Vehicle } from "./vehicle";
import { useVehicleAnimation } from "./useVehicleAnimation";

const SYMBOLS: Record<string, string> = {
  Bus: '<rect x="4" y="3" width="16" height="16" rx="4"/><path d="M4 11h16M8 19v2m8-2v2M8 15h.01M16 15h.01"/>',
  Tram: '<rect x="5" y="5" width="14" height="14" rx="3"/><path d="M5 11h14M9 5l3-3 3 3M8 19l-3 3m11-3 3 3"/>',
  Train: '<rect x="5" y="2" width="14" height="17" rx="5"/><path d="M5 10h14M9 15h.01M15 15h.01M8 19l-3 3m11-3 3 3"/>',
  Metro: '<rect x="4" y="3" width="16" height="17" rx="5"/><path d="M7 14V8l5 4 5-4v6M8 20l-2 2m10-2 2 2"/>',
  Ferry: '<path d="M3 14l9-4 9 4-3 6H6zM7 12V6h10v6M12 6V3M2 22h20"/>',
};

interface Props {
  vehicle: Vehicle;
  compact: boolean;
  followed: boolean;
  onFollow: (id: string | null) => void;
  onMove: (lat: number, lon: number) => void;
}

export const VehicleMarker = memo(function VehicleMarker({
  vehicle, compact, followed, onFollow, onMove,
}: Props) {
  const marker = useRef<LeafletMarker>(null);
  // Keep the React position stable; Leaflet owns animated updates.
  const initialPosition = useRef<LatLngTuple>([vehicle.lat, vehicle.lon]);
  useVehicleAnimation(marker, vehicle.lat, vehicle.lon, onMove);

  const { mode, route, heading } = vehicle;
  const icon = useMemo(() => {
    const color = MODE_COLORS[mode] || "#64748b";
    const label = route.replace(/[^a-zA-Z0-9 -]/g, "").slice(0, 12);
    const symbol = SYMBOLS[mode] || SYMBOLS.Bus;
    const direction = heading !== null && Number.isFinite(heading)
      ? `<span class="vehicle-heading" style="transform:rotate(${heading}deg)"><i></i></span>`
      : "";
    return divIcon({
      className: "live-vehicle-marker",
      html: `<span class="vehicle-badge ${followed ? "vehicle-followed" : ""}" style="background:${color}">${direction}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${symbol}</svg>${compact ? "" : `<span>${label}</span>`}</span>`,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });
  }, [mode, route, heading, compact, followed]);

  return (
    <Marker ref={marker} position={initialPosition.current} icon={icon} title={`${mode} ${route}`} zIndexOffset={followed ? 1000 : 0}>
      {mode} · {route}
      <Popup>
        <strong>{mode} · {route}</strong>
        <p>Vehicle: {vehicle.id}</p>
        <p>Speed: {vehicle.speed === null ? "N/A" : `${vehicle.speed.toFixed(1)} km/h`}</p>
        <p>Heading: {heading === null ? "N/A" : `${heading}°`}</p>
        <p>Schedule deviation: {vehicle.deviation === null ? "N/A" : `${vehicle.deviation} s (HFP raw)`}</p>
        <p>Updated: {new Date(vehicle.timestamp).toLocaleTimeString()}</p>
        <button type="button" className="vehicle-follow-button" onClick={() => onFollow(followed ? null : vehicle.id)}>{followed ? "Stop following" : "Follow vehicle"}</button>
      </Popup>
    </Marker>
  );
});
