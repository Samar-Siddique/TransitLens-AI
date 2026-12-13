import { useEffect, useMemo, useState } from "react";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Tooltip,
  useMap,
  useMapEvents,
} from "react-leaflet";

import "leaflet/dist/leaflet.css";

import { colors, modes, fmt } from "../../lib/chart-data";
import { Button } from "../ui/button";

// Map configuration

const MAP_CONFIG = {
  center: [60.2, 24.94],
  initialZoom: 10,
  individualStopZoom: 13,
  selectedStopZoom: 15,
  maxZoom: 19,
  tileUrl: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
};

// Spatial grouping utility

function groupStopsByZoom(rows, zoom) {
  if (zoom >= MAP_CONFIG.individualStopZoom) {
    return rows.map((row) => ({
      ...row,
      count: 1,
    }));
  }

  const cellSize = 0.035 / 2 ** (zoom - 10);
  const groups = new Map();

  for (const row of rows) {
    const latitude = Number(row.stop_lat);
    const longitude = Number(row.stop_lon);

    const groupKey = [
      Math.floor(latitude / cellSize),
      Math.floor(longitude / cellSize),
      row.transport_mode,
    ].join(":");

    const group = groups.get(groupKey) || {
      ...row,
      count: 0,
      scheduled_stop_visits: 0,
      latitudeSum: 0,
      longitudeSum: 0,
    };

    group.count += 1;
    group.scheduled_stop_visits += Number(row.scheduled_stop_visits) || 0;

    group.latitudeSum += latitude;
    group.longitudeSum += longitude;

    groups.set(groupKey, group);
  }

  return Array.from(groups.values()).map((group) => ({
    ...group,
    stop_lat: group.latitudeSum / group.count,
    stop_lon: group.longitudeSum / group.count,
  }));
}

// Map markers and interactions

function StopMarkers({ rows, selectedStop, onSelect }) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());

  useMapEvents({
    zoomend: () => setZoom(map.getZoom()),
  });

  // Keep the map responsive when its container changes size.

  useEffect(() => {
    const observer = new ResizeObserver(() => {
      map.invalidateSize();
    });

    observer.observe(map.getContainer());

    return () => observer.disconnect();
  }, [map]);

  // Focus the map on the selected stop.

  useEffect(() => {
    if (!selectedStop) return;

    const coordinates = [
      Number(selectedStop.stop_lat),
      Number(selectedStop.stop_lon),
    ];

    map.flyTo(
      coordinates,
      Math.max(map.getZoom(), MAP_CONFIG.selectedStopZoom),
      { duration: 0.8 },
    );
  }, [selectedStop, map]);

  const points = useMemo(() => groupStopsByZoom(rows, zoom), [rows, zoom]);

  const maximumVisits = useMemo(
    () =>
      points.reduce(
        (maximum, point) =>
          Math.max(maximum, Number(point.scheduled_stop_visits) || 0),
        1,
      ),
    [points],
  );

  function handleMarkerClick(point) {
    if (point.count > 1) {
      map.setView(
        [Number(point.stop_lat), Number(point.stop_lon)],
        Math.min(MAP_CONFIG.selectedStopZoom, zoom + 2),
      );

      return;
    }

    onSelect(point);
  }

  return points.map((point, index) => {
    const isGrouped = point.count > 1;

    const markerColor = colors[point.transport_mode] || "#64748b";

    const markerRadius =
      2 +
      9 * Math.sqrt((Number(point.scheduled_stop_visits) || 0) / maximumVisits);

    const markerLabel = isGrouped
      ? `${point.count} grouped stop records`
      : point.stop_name;

    return (
      <CircleMarker
        key={`${zoom}-${point.stop_id}-${point.transport_mode}-${index}`}
        center={[Number(point.stop_lat), Number(point.stop_lon)]}
        radius={markerRadius}
        pathOptions={{
          color: markerColor,
          fillColor: markerColor,
          fillOpacity: 0.45,
          weight: 1,
        }}
        eventHandlers={{
          click: () => handleMarkerClick(point),
        }}
      >
        <Tooltip>
          <div className="space-y-1">
            <p className="font-semibold">{markerLabel}</p>

            <p>{point.transport_mode}</p>

            <p>{fmt(point.scheduled_stop_visits)} scheduled visits</p>

            {isGrouped && (
              <p className="text-xs opacity-70">Click to zoom in</p>
            )}
          </div>
        </Tooltip>
      </CircleMarker>
    );
  });
}

// Transport mode filter

function TransportModeFilter({ selectedMode, onChange }) {
  return (
    <div className="mb-4 flex flex-wrap gap-2">
      {["", ...modes].map((mode) => (
        <Button
          key={mode || "all"}
          variant={selectedMode === mode ? "default" : "outline"}
          onClick={() => onChange(mode)}
          aria-pressed={selectedMode === mode}
          className="gap-2"
        >
          {mode && (
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: colors[mode] }}
            />
          )}

          {mode || "All modes"}
        </Button>
      ))}
    </div>
  );
}

// Stop search component

function StopSearch({ rows, onSelect }) {
  const [search, setSearch] = useState("");

  const matches = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return [];

    return rows
      .filter((row) =>
        String(row.stop_name || "")
          .toLowerCase()
          .includes(query),
      )
      .slice(0, 8);
  }, [rows, search]);

  function handleSelection(stop) {
    onSelect(stop);
    setSearch("");
  }

  return (
    <div className="relative mb-4">
      <input
        type="search"
        aria-label="Search transport stops"
        placeholder="Search stop name..."
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            setSearch("");
          }
        }}
        className="
          w-full rounded-lg border border-border
          bg-background px-4 py-3 text-sm
          outline-none transition-colors
          focus:border-blue-500
        "
      />

      {search.trim() && (
        <div
          className="
            absolute z-[1000] mt-1 w-full
            overflow-hidden rounded-lg border
            border-border bg-card shadow-lg
          "
        >
          {matches.length > 0 ? (
            matches.map((stop, index) => (
              <button
                type="button"
                key={`${stop.stop_id}-${stop.transport_mode}-${index}`}
                onClick={() => handleSelection(stop)}
                className="
                  flex w-full items-center justify-between
                  gap-3 px-4 py-3 text-left text-sm
                  transition-colors hover:bg-muted
                "
              >
                <span className="font-medium">{stop.stop_name}</span>

                <span className="flex items-center gap-2 text-xs">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor: colors[stop.transport_mode],
                    }}
                  />

                  {stop.transport_mode}
                </span>
              </button>
            ))
          ) : (
            <p className="p-4 text-sm text-muted-foreground">
              No matching stops found.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// Reusable stop information field

function StopDetail({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs text-muted-foreground">{label}</span>

      <span className="text-right text-sm font-medium">{value}</span>
    </div>
  );
}

// Selected stop information panel

function StopExplorer({ selectedStop, totalRecords }) {
  return (
    <aside className="rounded-xl border border-border p-4">
      <h4 className="text-base font-semibold">Stop explorer</h4>

      {selectedStop ? (
        <div className="mt-4 space-y-4">
          <div>
            <h5 className="text-lg font-semibold">{selectedStop.stop_name}</h5>

            <div className="mt-2 flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{
                  backgroundColor: colors[selectedStop.transport_mode],
                }}
              />

              <span className="text-sm text-muted-foreground">
                {selectedStop.transport_mode}
              </span>
            </div>
          </div>

          <div className="rounded-lg bg-muted/50 p-4">
            <p className="text-xs text-muted-foreground">
              Scheduled stop visits
            </p>

            <p className="mt-1 text-2xl font-bold text-blue-500">
              {fmt(selectedStop.scheduled_stop_visits)}
            </p>
          </div>

          <div className="space-y-3">
            <StopDetail
              label="Connected routes"
              value={fmt(selectedStop.connected_routes)}
            />

            <StopDetail
              label="Pickup events"
              value={fmt(selectedStop.regular_pickup_events)}
            />

            <StopDetail
              label="Fare zone"
              value={selectedStop.zone_id || "N/A"}
            />

            <StopDetail
              label="Latitude"
              value={Number(selectedStop.stop_lat).toFixed(4)}
            />

            <StopDetail
              label="Longitude"
              value={Number(selectedStop.stop_lon).toFixed(4)}
            />
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-2">
          <p className="text-sm text-muted-foreground">
            Select a stop on the map or search by its name to explore detailed
            service information.
          </p>

          <p className="text-xs text-muted-foreground">
            Zoom in to separate grouped stops.
          </p>
        </div>
      )}

      <div className="mt-5 border-t border-border pt-4">
        <p className="text-sm font-semibold">
          {fmt(totalRecords)} stop-mode records
        </p>

        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Larger circles represent more scheduled stop visits relative to other
          markers at the current zoom level. These values do not represent
          passenger counts.
        </p>
      </div>
    </aside>
  );
}

// Main geographical visualization

export default function MapView({ rows = [], dark = false }) {
  const [selectedMode, setSelectedMode] = useState("");
  const [selectedStop, setSelectedStop] = useState(null);

  const validStops = useMemo(() => {
    return rows.filter((row) => {
      const latitude = Number(row.stop_lat);
      const longitude = Number(row.stop_lon);

      const hasValidCoordinates =
        row.stop_lat != null &&
        row.stop_lon != null &&
        Number.isFinite(latitude) &&
        Number.isFinite(longitude) &&
        Math.abs(latitude) <= 90 &&
        Math.abs(longitude) <= 180;

      const matchesMode = !selectedMode || row.transport_mode === selectedMode;

      return hasValidCoordinates && matchesMode;
    });
  }, [rows, selectedMode]);

  // Reset the selected stop whenever filtered data changes.

  useEffect(() => {
    setSelectedStop(null);
  }, [rows, selectedMode]);

  return (
    <div className="space-y-4">
      <TransportModeFilter
        selectedMode={selectedMode}
        onChange={setSelectedMode}
      />

      <StopSearch rows={validStops} onSelect={setSelectedStop} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_250px]">
        <div className="relative overflow-hidden rounded-xl border border-border">
          <MapContainer
            center={MAP_CONFIG.center}
            zoom={MAP_CONFIG.initialZoom}
            maxZoom={MAP_CONFIG.maxZoom}
            preferCanvas
            className="z-0 h-[420px] w-full max-sm:h-[340px] md:h-[520px]"
          >
            {/* <TileLayer
              url={MAP_CONFIG.tileUrl}
              attribution={MAP_CONFIG.attribution}
              maxZoom={MAP_CONFIG.maxZoom}
              className={dark ? "transit-map-dark" : ""}
            /> */}

            <TileLayer
              key={dark ? "dark" : "light"}
              url={MAP_CONFIG.tileUrl}
              attribution={MAP_CONFIG.attribution}
              maxZoom={MAP_CONFIG.maxZoom}
              className={dark ? "transit-map-dark" : "transit-map-light"}
            />
            <StopMarkers
              rows={validStops}
              selectedStop={selectedStop}
              onSelect={setSelectedStop}
            />
          </MapContainer>

          {validStops.length === 0 && (
            <div
              className="
                pointer-events-none absolute inset-0 z-[500]
                flex items-center justify-center
              "
            >
              <p className="rounded-lg bg-card px-4 py-3 text-sm shadow-lg">
                No stops available for the selected filters.
              </p>
            </div>
          )}
        </div>

        <StopExplorer
          selectedStop={selectedStop}
          totalRecords={validStops.length}
        />
      </div>
    </div>
  );
}
