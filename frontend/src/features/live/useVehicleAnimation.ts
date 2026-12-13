import { useEffect } from "react";
import type { RefObject } from "react";
import type { Marker } from "leaflet";

export function useVehicleAnimation(
  marker: RefObject<Marker>,
  lat: number,
  lon: number,
  onMove: (lat: number, lon: number) => void,
) {
  useEffect(() => {
    const layer = marker.current;
    if (!layer) return;

    const start = layer.getLatLng();
    const distance = start.distanceTo([lat, lon]);
    if (distance === 0) return;

    if (distance > 500 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      layer.setLatLng([lat, lon]);
      onMove(lat, lon);
      return;
    }

    const started = performance.now();
    let frame = 0;
    const animate = (now: number) => {
      const progress = Math.min((now - started) / 850, 1);
      const nextLat = start.lat + (lat - start.lat) * progress;
      const nextLon = start.lng + (lon - start.lng) * progress;
      layer.setLatLng([nextLat, nextLon]);
      onMove(nextLat, nextLon);
      if (progress < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [marker, lat, lon, onMove]);
}
