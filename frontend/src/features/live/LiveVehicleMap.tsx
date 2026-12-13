import { useCallback, useEffect, useState } from "react";
import { MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { VehicleMarker } from "./VehicleMarker";
import type { Vehicle } from "./vehicle";
import "leaflet/dist/leaflet.css";
import "./vehicle-markers.css";

const ignoreMovement = () => {};

function VehicleLayer({ vehicles }: { vehicles: Vehicle[] }) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  const [followId, setFollowId] = useState<string | null>(null);
  const selected = vehicles.find((vehicle) => vehicle.id === followId);

  useMapEvents({
    zoomend: () => setZoom(map.getZoom()),
    dragstart: () => setFollowId(null),
  });

  useEffect(() => {
    if (followId && !selected) setFollowId(null);
  }, [followId, selected]);

  const follow = useCallback((id: string | null) => {
    setFollowId(id);
    if (id) {
      const vehicle = vehicles.find((item) => item.id === id);
      if (vehicle) map.setView([vehicle.lat, vehicle.lon], Math.max(map.getZoom(), 14));
    }
  }, [map, vehicles]);

  const followMovement = useCallback((lat: number, lon: number) => {
    map.panTo([lat, lon], { animate: false });
  }, [map]);

  return (
    <>
      {vehicles.map((vehicle) => (
        <VehicleMarker key={vehicle.id} vehicle={vehicle} compact={zoom < 12} followed={vehicle.id === followId} onFollow={follow} onMove={vehicle.id === followId ? followMovement : ignoreMovement} />
      ))}
      {selected && (
        <div className="vehicle-follow-status">
          Following {selected.mode} · {selected.route}
          <button type="button" onClick={() => setFollowId(null)}>Stop</button>
        </div>
      )}
    </>
  );
}

export function LiveVehicleMap({ vehicles, dark }: { vehicles: Vehicle[]; dark: boolean }) {
  return (
    <MapContainer center={[60.2, 24.94]} zoom={11} maxZoom={19} className="z-0 h-[540px] max-sm:h-[360px] w-full rounded-xl">
      <TileLayer key={String(dark)} url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' className={dark ? "transit-map-dark" : "transit-map-light"} />
      <VehicleLayer vehicles={vehicles} />
    </MapContainer>
  );
}
