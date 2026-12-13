import { useEffect, useMemo, useState } from "react";

import { Button } from "../../components/ui/button";
import { Loader } from "../../components/ui/loader";
import { Skeleton } from "../../components/ui/skeleton";

import { LiveVehicleMap } from "./LiveVehicleMap";
import { useLiveVehicles } from "./useLiveVehicles";
import { MODE_COLORS } from "./vehicle";

function LiveMonitor({ dark }: { dark: boolean }) {
  const { vehicles, status, lastUpdated } = useLiveVehicles();

  const [timedOut, setTimedOut] = useState(false);
  const [mode, setMode] = useState("All");
  const [route, setRoute] = useState("");

  // Initial loading state
  const hasReceivedData = lastUpdated != null;
  const isLoading = !hasReceivedData && !timedOut;

  // Loading timeout
  useEffect(() => {
    if (hasReceivedData) return;

    const timer = window.setTimeout(() => {
      setTimedOut(true);
    }, 20000);

    return () => window.clearTimeout(timer);
  }, [hasReceivedData]);

  // Filter vehicles by transport mode and route
  const visible = useMemo(
    () =>
      vehicles.filter(
        (vehicle) =>
          (mode === "All" || vehicle.mode === mode) &&
          vehicle.route
            .toLowerCase()
            .includes(route.trim().toLowerCase()),
      ),
    [vehicles, mode, route],
  );

  return (
    <div className="space-y-4">

      {/* Connection status */}
      <div role="status" className="flex flex-wrap gap-4 text-sm">
        <span className="font-semibold">
          MQTT: {status}
        </span>

        <span>
          Last position:{" "}
          {lastUpdated
            ? new Date(lastUpdated).toLocaleTimeString()
            : "Waiting for data"}
        </span>

        <span>
          {isLoading
            ? "Receiving live positions..."
            : !hasReceivedData
              ? "No positions received yet"
              : `${visible.length} visible vehicles`}
        </span>
      </div>

      {/* Transport mode KPI cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {["All", ...Object.keys(MODE_COLORS)].map((name) => (
          <button
            key={name}
            onClick={() => setMode(name)}
            aria-pressed={mode === name}
            className={`dashboard-card rounded-xl border p-4 text-left transition-colors ${
              mode === name
                ? "border-blue-500"
                : "border-border"
            }`}
          >
            <span
              className="text-sm"
              style={{ color: MODE_COLORS[name] }}
            >
              {name}
            </span>

            {isLoading ? (
              <Skeleton className="mt-2 h-8 w-14" />
            ) : (
              <strong className="block text-2xl">
                {!hasReceivedData
                  ? "—"
                  : name === "All"
                    ? vehicles.length
                    : vehicles.filter((v) => v.mode === name).length}
              </strong>
            )}
          </button>
        ))}
      </div>

      {/* Route search */}
      <input
        type="search"
        value={route}
        onChange={(event) => setRoute(event.target.value)}
        aria-label="Filter live route"
        placeholder="Search route number..."
        className="w-full rounded-lg border border-border bg-background p-3 text-sm"
      />

      {/* Loading timeout message */}
      {timedOut && !hasReceivedData && (
        <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
          <p className="text-sm font-medium text-amber-600">
            Taking longer than expected
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            Waiting for HSL vehicle positions.
            Tracking will continue automatically.
          </p>
        </div>
      )}

      {/* Empty state */}
      {hasReceivedData && !visible.length && (
        <p className="text-sm text-muted-foreground">
          No matching fresh positions yet. This does
          not mean no services are operating.
        </p>
      )}

      {/* Live map and loading overlay */}
      <div
        className="relative isolate overflow-hidden rounded-xl"
        aria-busy={isLoading}
      >
        <LiveVehicleMap vehicles={visible} dark={dark} />

        {isLoading && (
          <div className="absolute inset-0 z-[1000] flex items-center justify-center bg-card/80 backdrop-blur-sm">
            <Loader
              title="Locating live vehicles"
              description="Receiving real-time positions from HSL"
              className="w-full px-4"
            />
          </div>
        )}
      </div>

      {/* Data source information */}
      <p className="text-xs text-muted-foreground">
        Source: HSL High-Frequency Positioning.
        Positions refresh every second; records older
        than 60 seconds are removed. Counts reflect
        received vehicles, not the entire fleet.
        Scheduled dashboard date filters do not
        apply here.
      </p>
    </div>
  );
}

export default function LiveTrackingSection({
  dark,
}: {
  dark: boolean;
}) {
  const [enabled, setEnabled] = useState(false);

  return (
    <section
      id="live"
      className="scroll-mt-24 space-y-4 rounded-xl border border-border bg-card p-5 max-sm:p-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">
            Live vehicle tracking
          </h2>

          <p className="text-sm text-muted-foreground">
            Explore current HSL vehicle positions.
          </p>
        </div>

        <Button onClick={() => setEnabled((value) => !value)}>
          {enabled ? "Stop tracking" : "Start live tracking"}
        </Button>
      </div>

      {enabled ? (
        <LiveMonitor dark={dark} />
      ) : (
        <p className="text-sm text-muted-foreground">
          Start tracking to connect to the live feed.
        </p>
      )}
    </section>
  );
}
