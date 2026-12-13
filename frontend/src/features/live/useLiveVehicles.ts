import { useEffect, useState } from "react";
import mqtt from "mqtt";
import { parseVehicle, type Vehicle } from "./vehicle";

const BROKER = "wss://mqtt.hsl.fi:443/";
const TOPIC = '/hfp/v2/journey/#';

export function useLiveVehicles() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [status, setStatus] = useState("Connecting");
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);

  useEffect(() => {
    const latest = new Map<string, Vehicle>();
    const client = mqtt.connect(BROKER, {
      reconnectPeriod: 3000,
      connectTimeout: 15000,
      clean: true,
    });
    client.on("connect", () => {
      client.subscribe(TOPIC, (error) => {
        setStatus(error ? "Subscription failed" : "Connected");
      });
    });
    client.on("reconnect", () => setStatus("Reconnecting"));
    client.on("offline", () => setStatus("Offline"));
    client.on("close", () => setStatus("Disconnected"));
    client.on("error", () => setStatus("Connection error"));
    client.on("message", (topic, message) => {
      try {
        const vehicle = parseVehicle(topic, message.toString());
        if (!vehicle) return;
        const previous = latest.get(vehicle.id);
        if (!previous || previous.timestamp <= vehicle.timestamp) {
          latest.set(vehicle.id, vehicle);
        }
      } catch (error) {
        console.debug("Vehicle parsing error:", error);
      }
    });
    const timer = window.setInterval(() => {
      for (const [id, vehicle] of latest) {
        if (Date.now() - vehicle.timestamp > 60000) latest.delete(id);
      }
      const snapshot = Array.from(latest.values());
      setVehicles(snapshot);
      if (snapshot.length)
        setLastUpdated(Math.max(...snapshot.map((v) => v.timestamp)));
    }, 1000);
    return () => {
      window.clearInterval(timer);
      client.removeAllListeners();
      client.end(true);
    };
  }, []);

  return { vehicles, status, lastUpdated };
}
