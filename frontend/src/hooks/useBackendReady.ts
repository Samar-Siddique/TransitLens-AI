
import { useEffect, useState } from "react";
import axios from "axios";

const API_URL = (
  import.meta.env.VITE_API_URL || "/api"
).replace(/\/+$/, "");

const RETRY_DELAY = 3000;
const STARTUP_TIMEOUT = 180000;
const REQUEST_TIMEOUT = 15000;

type BackendStatus = "connecting" | "ready" | "unavailable";

export function useBackendReady() {
  const [status, setStatus] =
    useState<BackendStatus>("connecting");

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const startedAt = Date.now();

    let retryTimer: ReturnType<typeof setTimeout>;
    let active = true;

    async function checkBackend() {
      if (!active) return;

      try {
        const response = await axios.get(
          `${API_URL}/health`,
          {
            timeout: REQUEST_TIMEOUT,
            signal: controller.signal,
          },
        );

        if (
          !response.data ||
          typeof response.data !== "object"
        ) {
          throw new Error("Invalid health response");
        }

        if (active) {
          setStatus("ready");
        }
      } catch {
        if (!active || controller.signal.aborted) {
          return;
        }

        if (Date.now() - startedAt >= STARTUP_TIMEOUT) {
          setStatus("unavailable");
          return;
        }

        retryTimer = setTimeout(
          checkBackend,
          RETRY_DELAY,
        );
      }
    }

    checkBackend();

    return () => {
      active = false;
      controller.abort();
      clearTimeout(retryTimer);
    };
  }, [attempt]);

  function retry() {
    setStatus("connecting");
    setAttempt((previous) => previous + 1);
  }

  return { status, retry };
}
